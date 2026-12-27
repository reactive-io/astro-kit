import { uuid } from '../crypto.js';
import { nowString } from '../time.js';
import { z } from 'astro/zod';

const zx = {
  uuid({ error = 'Valid UUID is required', ...params } = {}) {
    return z.uuid({ error, ...params }).default(uuid);
  },
  timestamp({ precision, error = 'Valid datetime is required' } = {}) {
    return z.iso.datetime({ precision, error }).default(nowString);
  },
  datetime({ precision, error = 'Valid datetime is required' } = {}) {
    return z.iso.datetime({ precision, error });
  },
  localtime({ precision, error = 'Valid localtime is required' } = {}) {
    return z.iso.datetime({ local: true, precision, error });
  },
  dateonly({ error = 'Valid date is required' } = {}) {
    return z.iso.date({ error });
  },
  timeonly({ precision, error = 'Valid time is required' } = {}) {
    return z.iso.time({ precision, error });
  },
  zipcode({ error = 'Valid ##### zipcode is required' } = {}) {
    return z.string({ error }).regex(/^[0-9]{5}$/, { error });
  },
  phone_number({ error = 'Valid ###-###-#### phone number is required' } = {}) {
    return z.string({ error }).regex(/^[0-9]{3}-[0-9]{3}-[0-9]{4}$/, { error });
  },
  checkbox({ error } = {}) {
    let checkbox = z.union([
      z.boolean(),
      z.stringbool({ falsy: ['false', '0', 'off', 'no', 'n', ''] }),
    ]).default(false);
    if (error) checkbox = checkbox.refine(val => val, { error });
    return checkbox;
  },
  file({ error, maxSize, types } = {}) {
    let file = z.instanceof(File, { error: error || 'Valid file is required' });
    if (error) file = file.refine(f => f.size > 0, { error });
    if (maxSize) file = file.refine(f => f.size <= maxSize * 1024 * 1024, { error: `File size must be less than or equal to ${maxSize}MB` });
    if (types) file = file.refine(f => f.size ? types.includes(f.type) : true, { error: `Only ${types.join(', ')} files are allowed` });
    return file;
  },
};

export { z, zx };
