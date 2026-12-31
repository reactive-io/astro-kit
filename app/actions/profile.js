import { z, zx } from '@kit/astro/schema';
import { defineAction, ActionError } from '@kit/astro/actions';
import { updateSessionUserAttributes } from '@kit/astro/session';
import TimeZones from '@kit/constants/TimeZones';

export default {
  updateUserAttributes: defineAction({
    input: z.object({
      zoneinfo: z.enum(TimeZones, { error: 'Valid time zone is required' }),
      nickname: z.string().optional(),
      preferred_username: z.string().optional(),
      website: z.string().url({ error: 'Valid website URL is required' }).optional(),
      address: z.string().optional(),
      birthdate: zx.dateonly({ error: 'Valid birthdate (YYYY-MM-DD) is required' }).optional(),
    }),
    handler: async function ({ input }, context) {
      try {
        await updateSessionUserAttributes(context, input);
      }
      catch (error) {
        throw new ActionError({
          code: 'BAD_REQUEST',
          message: error.message,
        });
      }

      return { updated: true };
    },
  }),
};
