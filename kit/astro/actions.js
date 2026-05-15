export { actions, ActionError, isActionError, isInputError } from 'astro:actions';

import { z } from 'astro/zod';

import { fromSecureProps } from './secureProps';
import { defineAction as astroDefineAction } from 'astro:actions';

export function defineAction({ input = z.object(), handler }) {
  return astroDefineAction({
    accept: 'form',
    input: input.extend({
      p: z.optional(z.string().base64().transform(fromSecureProps)),
    }),
    handler: function ({ p: props, ...input }, context) {
      return handler({ props, input }, context);
    },
  });
};

export function getActionName(context) {
  return context.locals.session.actionName;
}

export function getActionData(context, handler) {
  return getActionResult(context, handler).data;
}

export function getActionResult(context, handler) {
  if (handler) {
    const resp = typeof handler === 'function'
      ? context.getActionResult(handler)
      : context.locals.session.actionName === handler && context.locals.session.actionResult;
    if (resp) {
      const { data = {} } = resp;
      return { result: true, name: context.locals.session.actionName, data };
    }
    else {
      return { result: false, data: {} };
    }
  }
  else {
    const { actionName: name, actionResult: { data = {} } = {} } = context.locals.session;
    const result = !!name;
    return { result, name, data };
  }
}
