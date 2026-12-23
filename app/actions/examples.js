import { z, zx } from '@kit/astro/schema';
import { defineAction, ActionError } from '@kit/astro/actions';
import { updateSessionUserAttributes } from '@kit/astro/session';
import { zipQuery, pivotArray } from '@kit/arrays';
import TimeZones from '@kit/constants/TimeZones';

import * as time from '@kit/time';

export default {
  testFormValidation: defineAction({
    input: z.object({
      first_name: z.string({ error: 'First name is required' }),
      middle_initial: z.string().optional(),
      last_name: z.string({ error: 'Last name is required' }),
      type: z.enum(['House', 'Condo'], { error: 'Type is required' }),
      city: z.string({ error: 'City is required' }),
      state: z.enum(['TX'], { error: 'Only Texas is allowed' }),
      zipcode: zx.zipcode({ error: 'Valid Zip Code is required' }),
      additional_notes: z.string({ error: 'Notes are required' }),
      tasks: z.number({ error: 'Must be a number' }).gt(0, { error: 'Must be a positive number' }).array(),
      dynamic_list_one: z.string().min(1, { error: 'Blank list items are not allowed' }).array(),
      dynamic_list_two: z.number().gt(1, { error: 'Blank list items are not allowed' }).array(),
      dynamic_select_list: z.enum(['A', 'B'], { error: 'Only Apple and Banana are valid' }).array(),
      file_upload: zx.file({
        error: 'File Upload is required',
        maxSize: 1, // in MB
        types: ['image/jpeg', 'image/png'],
      }),
      agree: zx.checkbox({ error: 'You must agree to the terms' }),
    }),
    handler: async function ({ input }) {
      console.log(input);
      throw new ActionError({
        code: 'BAD_REQUEST',
        message: 'Something else went wrong, and you have to fix it!',
      });
    },
  }),

  testFormAction: defineAction({
    input: z.object({
      first_name: z.string({ error: 'First Name is required!' }),
      last_name: z.string({ error: 'Last Name is required!' }),
    }),
    handler: function ({ props: { method, type = 'info' }, input: { first_name, last_name } }) {
      if (first_name === 'throw' || last_name == 'error') {
        throw new ActionError({
          code: 'BAD_REQUEST',
          message: 'Something else went wrong, and you have to fix it!',
        });
      }
      else {
        const note = `Good Job ${first_name} ${last_name}, your ${method} request is complete!`;
        return {
          method, first_name, last_name,
          alert: {
            type: type,
            text: note,
          },
          toast: {
            icon: 'coin',
            head: 'Success: Good Job!',
            body: note,
          },
        };
      }
    },
  }),

  testTimeForm: defineAction({
    input: z.object({
      dateonly: zx.dateonly(),
      timeonly: zx.timeonly(),
      datetime: zx.localtime(),
    }),
    handler: function ({ input: { dateonly, timeonly, datetime } }, { locals: { timezone } }) {
      const dateonlyUTC = time.convertLocalToUTC(dateonly, timezone);
      const datetimeUTC = time.convertLocalToUTC(datetime, timezone);
      const dateAndTimeUTC = time.convertLocalDateAndTimeToUTC(dateonly, timeonly, timezone);

      return {
        alert: {
          type: 'info',
          text: `Timezone: ${timezone} - Date UTC: ${dateonlyUTC} - Date And Time: ${dateAndTimeUTC} - DateTime: ${datetimeUTC}`,
        },
      };
    },
  }),

  testActionButton: defineAction({
    handler: function ({ props: { method, first_name, last_name } }) {
      return { method, first_name, last_name,
        alert: {
          type: 'info',
          text: 'Your request was successful!',
        },
        toast: {
          body: 'Your request is complete!',
        },
      };
    },
  }),

  testTableQuery: defineAction({
    input: z.object({
      keys: z.string().array(),
      conds: z.string().array(),
      values: z.string().array(),
    }),
    handler: function ({ input: { keys, conds, values } }) {
      const query = zipQuery(keys, conds, values);
      const input = pivotArray(keys, conds, values);

      return { load: true, query, input };
    },
  }),

  testInputList: defineAction({
    input: z.object({
      keys: z.enum(['id', 'given_name'], { error: 'Only ID or First Name is supported' }).array(),
      conds: z.enum(['eq', 'ne'], { error: 'Only Equals or Not Equals is supported' }).array(),
      values: z.string().min(1, { error: 'Blank list items are not allowed' }).array(),
      fields: z.string().array(),
      selects: z.string().array(),
    }),
    handler: function ({ input }) {
      return input;
    },
  }),

  updateUserAttributes: defineAction({
    input: z.object({
      zoneinfo: z.enum(TimeZones, { error: 'Valid time zone is required' }),
      nickname: z.string().optional(),
      birthdate: zx.dateonly({ error: 'Valid birthdate (YYYY-MM-DD) is required' }).optional(),
    }),
    handler: async function ({ input }, context) {
      console.log(input);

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
