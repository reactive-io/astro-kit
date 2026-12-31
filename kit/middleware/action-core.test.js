import test from 'node:test';
import assert from 'node:assert';

import { createActionHandler } from './action-core.js';

class MockActionError extends Error {
  constructor({ code, message }) {
    super(message);
    this.code = code;
    this.status = code === 'FORBIDDEN' ? 403 : 400;
  }
}

function makeDeps(action) {
  const calls = { setActionResult: [] };
  const getActionContext = () => ({
    action,
    setActionResult(name, result) {
      calls.setActionResult.push({ name, result });
    },
    serializeActionResult(result) {
      if (result.error) {
        return {
          body: JSON.stringify({ code: result.error.code, message: result.error.message }),
          status: result.error.status ?? 400,
          contentType: 'application/json',
        };
      }
      return {
        body: JSON.stringify(result.data ?? {}),
        status: 200,
        contentType: 'application/json+devalue',
      };
    },
    deserializeActionResult(serialized) {
      return { data: JSON.parse(serialized.body) };
    },
  });

  return {
    calls,
    handler: createActionHandler({ getActionContext, ActionError: MockActionError }),
  };
}

function makeContext({
  isPrerendered = false,
  headers = {},
  locals = {},
  sessionData = {},
  hasSession = true,
} = {}) {
  const store = new Map(Object.entries(sessionData));
  const deleted = [];

  return {
    isPrerendered,
    request: { headers: new Headers(headers) },
    locals,
    store,
    deleted,
    session: hasSession
      ? {
          get: async key => store.get(key),
          set(key, value) {
            store.set(key, value);
          },
          delete(key) {
            deleted.push(key);
            store.delete(key);
          },
        }
      : undefined,
  };
}

test('actionHandler skips prerendered routes and requests without session', async () => {
  const { handler } = makeDeps(undefined);
  const ok = new Response('ok');

  for (const ctx of [
    makeContext({ isPrerendered: true }),
    makeContext({ hasSession: false }),
  ]) {
    let called = false;
    const res = await handler(ctx, async () => {
      called = true;
      return ok;
    });
    assert.strictEqual(called, true);
    assert.strictEqual(res, ok);
  }
});

test('actionHandler blocks RPC actions without invoking handler or next', async () => {
  let actionCalled = false;
  const { handler } = makeDeps({
    calledFrom: 'rpc',
    name: 'examples.test',
    handler: async () => {
      actionCalled = true;
      return { data: {} };
    },
  });

  let nextCalled = false;
  const res = await handler(makeContext(), async () => {
    nextCalled = true;
    return new Response('next');
  });

  assert.strictEqual(actionCalled, false);
  assert.strictEqual(nextCalled, false);
  assert.strictEqual(res.status, 403);
  assert.deepStrictEqual(await res.json(), { code: 'FORBIDDEN', message: 'RPC Action Error' });
});

test('actionHandler fails closed on form actions without matching CSRF token', async () => {
  let actionCalled = false;
  const { handler } = makeDeps({
    calledFrom: 'form',
    name: 'examples.save',
    handler: async () => {
      actionCalled = true;
      return { data: { saved: true } };
    },
  });

  const scenarios = [
    { sessionData: {}, headers: { 'x-astro-csrf-token': 'secret' } },
    { sessionData: { 'astro.config': { csrfToken: 'secret' } }, headers: {} },
    { sessionData: { 'astro.config': { csrfToken: 'secret' } }, headers: { 'x-astro-csrf-token': 'wrong' } },
  ];

  for (const scenario of scenarios) {
    let nextCalled = false;
    const res = await handler(makeContext(scenario), async () => {
      nextCalled = true;
      return new Response('next');
    });
    assert.strictEqual(actionCalled, false);
    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.status, 403);
    assert.deepStrictEqual(await res.json(), { code: 'FORBIDDEN', message: 'CSRF Token Error' });
  }
});

test('actionHandler returns immediate serialized response on error or x-action-result without storing flash state', async () => {
  const errorDeps = makeDeps({
    calledFrom: 'form',
    name: 'examples.fail',
    handler: async () => ({ error: new MockActionError({ code: 'BAD_REQUEST', message: 'Invalid input' }) }),
  });

  const errCtx = makeContext({
    sessionData: { 'astro.config': { csrfToken: 'tok' } },
    headers: { 'x-astro-csrf-token': 'tok' },
  });
  const errRes = await errorDeps.handler(errCtx, async () => new Response('next'));
  assert.strictEqual(errRes.status, 400);
  assert.deepStrictEqual(await errRes.json(), { code: 'BAD_REQUEST', message: 'Invalid input' });
  assert.strictEqual(errCtx.store.has('astro.action'), false);

  const resultDeps = makeDeps({
    calledFrom: 'form',
    name: 'examples.save',
    handler: async () => ({ data: { saved: true } }),
  });

  const resultCtx = makeContext({
    sessionData: { 'astro.config': { csrfToken: 'tok' } },
    headers: { 'x-astro-csrf-token': 'tok', 'x-action-result': 'true' },
  });
  const resultRes = await resultDeps.handler(resultCtx, async () => new Response('next'));
  assert.strictEqual(resultRes.status, 200);
  assert.strictEqual(resultRes.headers.get('Content-Type'), 'application/json+devalue');
  assert.deepStrictEqual(await resultRes.json(), { saved: true });
  assert.strictEqual(resultCtx.store.has('astro.action'), false);
});

test('actionHandler stores flash state and forwards X-Action-Redirect on form success', async () => {
  const { handler } = makeDeps({
    calledFrom: 'form',
    name: 'examples.save',
    handler: async () => ({ data: { id: 42 } }),
  });

  const ctx = makeContext({
    sessionData: { 'astro.config': { csrfToken: 'tok' } },
    headers: { 'x-astro-csrf-token': 'tok' },
    locals: { actionRedirect: '/done' },
  });
  const res = await handler(ctx, async () => new Response('next'));

  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.headers.get('Content-Type'), 'application/json+devalue');
  assert.strictEqual(res.headers.get('X-Action-Redirect'), '/done');
  assert.strictEqual(await res.text(), '');
  assert.deepStrictEqual(ctx.store.get('astro.action'), {
    name: 'examples.save',
    result: {
      body: JSON.stringify({ id: 42 }),
      status: 200,
      contentType: 'application/json+devalue',
    },
  });
});

test('actionHandler replays and clears pending astro.action flash state on next request', async () => {
  const serialized = {
    body: JSON.stringify({ id: 42 }),
    status: 200,
    contentType: 'application/json+devalue',
  };
  const { handler, calls } = makeDeps(undefined);
  const ctx = makeContext({
    sessionData: {
      'astro.action': {
        name: 'examples.save',
        result: serialized,
      },
    },
  });

  let nextCalled = false;
  const ok = new Response('ok');
  const res = await handler(ctx, async () => {
    nextCalled = true;
    return ok;
  });

  assert.strictEqual(nextCalled, true);
  assert.strictEqual(res, ok);
  assert.strictEqual(ctx.locals.actionName, 'examples.save');
  assert.deepStrictEqual(ctx.locals.actionResult, { data: { id: 42 } });
  assert.deepStrictEqual(ctx.deleted, ['astro.action']);
  assert.strictEqual(ctx.store.has('astro.action'), false);
  assert.deepStrictEqual(calls.setActionResult, [{ name: 'examples.save', result: serialized }]);
});
