export { actions, ActionError, isActionError, isInputError } from 'astro:actions';

import { ActionError, defineAction as astroDefineAction } from 'astro:actions';
import { z } from 'astro/zod';

import { fromActionProps } from './secureProps';

export function defineAction({ input = z.object(), handler }) {
  return astroDefineAction({
    accept: 'form',
    input: input.extend({
      _p: z.string({ error: 'Your request has failed! Reload the page and try again.' }),
    }),
    handler: async function ({ _p, ...input }, context) {
      let props;
      try {
        props = await fromActionProps(context, context.url.searchParams.get('_action'), _p);
      }
      catch (error) {
        throw new ActionError({
          code: 'BAD_REQUEST',
          message: error.message,
        });
      }

      return handler({ props, input }, context);
    },
  });
}

export function getActionName(context) {
  return context.locals.actionName;
}

export function getActionData(context, handler) {
  return getActionResult(context, handler).data;
}

export function getActionResult(context, handler) {
  if (handler) {
    const resp = typeof handler === 'function'
      ? context.getActionResult(handler)
      : context.locals.actionName === handler && context.locals.actionResult;
    if (resp) {
      const { data = {} } = resp;
      return { result: true, name: context.locals.actionName, data };
    }
    else {
      return { result: false, data: {} };
    }
  }
  else {
    const { actionName: name, actionResult: { data = {} } = {} } = context.locals;
    const result = !!name;
    return { result, name, data };
  }
}
