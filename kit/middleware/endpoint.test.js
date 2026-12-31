import test from 'node:test';
import assert from 'node:assert';

import endpointHandler from './endpoint.js';

function makeContext({
  method = 'POST',
  isPrerendered = false,
  module,
  csrfToken,
  headerToken,
  hasSession = true,
} = {}) {
  const headers = new Headers();
  if (headerToken !== undefined) headers.set('x-astro-csrf-token', headerToken);

  return {
    isPrerendered,
    request: { method, headers },
    locals: { module },
    session: hasSession
      ? {
          get: async key => (key === 'astro.config' ? (csrfToken ? { csrfToken } : undefined) : undefined),
        }
      : undefined,
  };
}

test('endpointHandler passes through safe methods and prerendered routes', async () => {
  const ok = new Response('ok');
  for (const method of ['GET', 'HEAD', 'OPTIONS']) {
    let called = false;
    const res = await endpointHandler(makeContext({ method }), async () => {
      called = true;
      return ok;
    });
    assert.strictEqual(called, true);
    assert.strictEqual(res, ok);
  }

  let prerenderCalled = false;
  const res = await endpointHandler(makeContext({ method: 'POST', isPrerendered: true }), async () => {
    prerenderCalled = true;
    return ok;
  });
  assert.strictEqual(prerenderCalled, true);
  assert.strictEqual(res, ok);
});

test('endpointHandler returns 403 on mutating requests without valid CSRF token', async () => {
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    const scenarios = [
      { method, hasSession: false, headerToken: 'secret' },
      { method, csrfToken: undefined, headerToken: 'secret' },
      { method, csrfToken: 'secret', headerToken: undefined },
      { method, csrfToken: 'secret', headerToken: 'wrong' },
      { method, csrfToken: 'secret', headerToken: 'wrong', module: undefined },
      { method, csrfToken: 'secret', headerToken: 'wrong', module: { authenticated: true } },
    ];

    for (const scenario of scenarios) {
      let called = false;
      const res = await endpointHandler(makeContext(scenario), async () => {
        called = true;
        return new Response('should-not-run');
      });
      assert.strictEqual(called, false);
      assert.strictEqual(res.status, 403);
    }
  }
});

test('endpointHandler allows mutating requests with valid CSRF token', async () => {
  const ok = new Response('ok');
  let called = false;
  const res = await endpointHandler(makeContext({
    method: 'POST',
    csrfToken: 'valid-token',
    headerToken: 'valid-token',
  }), async () => {
    called = true;
    return ok;
  });

  assert.strictEqual(called, true);
  assert.strictEqual(res, ok);
});

test('endpointHandler skips CSRF when module exports authenticated = false', async () => {
  const ok = new Response('ok');
  let called = false;
  const res = await endpointHandler(makeContext({
    method: 'POST',
    module: { authenticated: false },
  }), async () => {
    called = true;
    return ok;
  });

  assert.strictEqual(called, true);
  assert.strictEqual(res, ok);
});
