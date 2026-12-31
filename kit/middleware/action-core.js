import { safeEqual } from '../crypto.js';

export function createActionHandler({ getActionContext, ActionError }) {
  const rpcError = new ActionError({
    code: 'FORBIDDEN',
    message: 'RPC Action Error',
  });

  const csrfError = new ActionError({
    code: 'FORBIDDEN',
    message: 'CSRF Token Error',
  });

  return async function actionHandler(context, next) {
    if (context.isPrerendered || !context.session) return next();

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

    // Require a matching CSRF token in constant time for all form Action requests.
    if (action?.calledFrom === 'form') {
      const astroConfig = await context.session.get('astro.config');
      const csrfToken = astroConfig?.csrfToken;
      if (!csrfToken || !safeEqual(csrfToken, headers.get('x-astro-csrf-token'))) {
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
        context.session.set('astro.action', {
          name: actionName,
          result: actionResultSerialized,
        });

        if (context.locals.actionRedirect) actionResultHeaders['X-Action-Redirect'] = context.locals.actionRedirect;

        return new Response(null, {
          status: actionResultSerialized.status,
          headers: actionResultHeaders,
        });
      }
    }
    else {
      const pendingAction = await context.session.get('astro.action');
      if (pendingAction) {
        const { name: actionName, result: actionResultSerialized } = pendingAction;
        const actionResult = deserializeActionResult(actionResultSerialized);

        context.locals.actionName = actionName;
        context.locals.actionResult = actionResult;

        context.session.delete('astro.action');

        setActionResult(actionName, actionResultSerialized);
      }
    }

    return next();
  };
}
