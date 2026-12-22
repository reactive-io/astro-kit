import uuid from '../uuid';
import { nowString } from '../time';
import { z } from 'astro/zod';

const zx = {
  uuid(size = 16, params = {}) {
    return z.string(params).regex(new RegExp(`^[A-Za-z0-9+/]{${size}}$`), { error: `Must be a valid ${size} character UUID` }).default(() => uuid(size));
  },
  timestamp({ precision, error = 'Valid datetime is required' } = {}) {
    return z.iso.datetime({ precision, error }).default(() => nowString());
  },
  datetime({ precision, error = 'Valid datetime is required' } = {}) {
    return z.iso.datetime({ precision, error });
  },
  localtime({ precision, error = 'Valid localtime is required' } = {}) {
    return z.iso.datetime({ local: true, precision, error });
  },
  dateonly({ precision, error = 'Valid date is required' } = {}) {
    return z.iso.date({ precision, error });
  },
  timeonly({ precision, error = 'Valid time is required' } = {}) {
    return z.iso.time({ precision, error });
  },
  zipcode(params = {}) {
    return z.string(params).regex(/^[0-9]{5}$/, { error: 'Valid ##### zipcode is required' });
  },
  phone_number(params = {}) {
    return z.string(params).regex(/^[0-9]{3}-[0-9]{3}-[0-9]{4}$/, { error: 'Valid ###-###-#### phone number is required' });
  },
  checkbox({ error } = {}) {
    let checkbox = z.coerce.boolean().default(false);
    if (error) checkbox = checkbox.refine(val => val, { error });
    return checkbox;
  },
  file({ error, maxSize, types } = {}) {
    let file = z.instanceof(File);
    if (error) file = file.refine(f => f.size > 0, { error });
    if (maxSize) file = file.refine(f => f.size < maxSize * 1024 * 1024, { error: `File size must be less than ${maxSize}MB` });
    if (types) file = file.refine(f => f.size ? types.includes(f.type) : true, { error: `Only ${types.join(', ')} files are allowed` });
    return file;
  },
};

export { z, zx };
