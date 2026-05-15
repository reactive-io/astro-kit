import { getActionContext, ActionError } from 'astro:actions';

const rpcError = new ActionError({
  code: 'FORBIDDEN',
  message: 'RPC Action Error',
});

const csrfError = new ActionError({
  code: 'FORBIDDEN',
  message: 'CSRF Token Error',
});

export default async function actionHandler(context, next) {
  if (context.isPrerendered || !context.locals.session) return next();

  const { request: { headers } } = context;
  const { action, setActionResult, serializeActionResult, deserializeActionResult } = getActionContext(context);

  // Deny all RPC Action requests.
  if (action?.calledFrom === 'rpc') {
    const serializedError = serializeActionResult({ error: rpcError });
    return new Response(serializedError.body, {
      status: serializedError.status,
      headers: {
        'Content-Type': serializedError.contentType,
      },
    });
  }

  // If session has a CSRF token, ensure it matches with the Action request.
  if (action?.calledFrom === 'form') {
    if (context.locals.session.csrfToken && (context.locals.session.csrfToken !== headers.get('x-action-csrf-token'))) {
      const serializedError = serializeActionResult({ error: csrfError });
      return new Response(serializedError.body, {
        status: serializedError.status,
        headers: {
          'Content-Type': serializedError.contentType,
        },
      });
    }

    const actionName = action.name;
    const actionResult = await action.handler();
    const actionResultSerialized = serializeActionResult(actionResult);
    const actionResultHeaders = {
      'Content-Type': actionResultSerialized.contentType,
    };

    if (actionResult.error || headers.get('x-action-result')) {
      return new Response(actionResultSerialized.body, {
        status: actionResultSerialized.status,
        headers: actionResultHeaders,
      });
    }
    else {
      await context.locals.session.actionUpdate(actionName, actionResultSerialized);

      if (context.locals.actionRedirect) actionResultHeaders['X-Action-Redirect'] = context.locals.actionRedirect;

      return new Response(null, {
        status: actionResultSerialized.status,
        headers: actionResultHeaders,
      });
    }
  }
  else {
    if (context.locals.session.actionName) {
      const { actionName, actionResultSerialized } = context.locals.session;
      const actionResult = deserializeActionResult(actionResultSerialized);

      context.locals.session.actionResult = actionResult;

      await context.locals.session.actionUpdate();

      setActionResult(actionName, actionResultSerialized);
    }
  }

  return next();
}
