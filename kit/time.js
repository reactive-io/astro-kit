import {
  format as dateFnsFormat,
  formatISO as dateFnsFormatISO,
  startOfDay as dateFnsStartOfDay,
  getUnixTime as dateFnsGetUnixTime,
  fromUnixTime as dateFnsFromUnixTime,
  parseISO as dateFnsParseISO,
} from 'date-fns';
import { TZDate, tz } from '@date-fns/tz';

const FORMAT_PRESETS = {
  'unix': 't',
  'time': 'hh:mmaaa',
  'date': 'MM/dd/yyyy',
  'datetime': 'MM/dd/yyyy hh:mm a',
  'fulltime': 'MM/dd/yyyy hh:mm:ss a',
  'zonetime': 'MM/dd/yyyy hh:mm:ss a xxx',
  'timeonly-local': 'HH:mm',
  'dateonly-local': 'yyyy-MM-dd',
  'datetime-local': 'yyyy-MM-dd\'T\'HH:mm',
  'fulltime-local': 'yyyy-MM-dd\'T\'HH:mm:ss',
};

export function now(timezone = 'UTC') {
  return TZDate.tz(timezone);
}

export function nowString(timezone) {
  return toString(now(timezone));
}

export function nowLocalString(timezone) {
  return toLocalString(now(timezone));
}

export function today(timezone = 'UTC') {
  return dateFnsStartOfDay(now(timezone));
}

export function todayString(timezone) {
  return format(today(timezone), 'dateonly-local');
}

export function clockString(timezone) {
  return format(now(timezone), 'timeonly-local');
}

export function toString(datetime) {
  return datetime ? format(datetime, 'utc') : undefined;
}

export function toLocalString(datetime) {
  return datetime ? format(datetime, 'datetime-local') : undefined;
}

export function toLocalDateAndTimeString(datetime) {
  const datetimeLocal = toLocalString(datetime);
  return datetimeLocal ? datetimeLocal.split('T') : undefined;
}

export function convertLocalToUTC(datetime, localzone = 'UTC') {
  const parsed = parseLocal(datetime, localzone, 'UTC');
  return parsed ? toString(parsed) : undefined;
}

export function convertUTCToLocal(datetime, timezone = 'UTC') {
  const parsed = parse(datetime, 'UTC');
  return parsed ? toLocalString(parsed.withTimeZone(timezone)) : undefined;
}

export function convertUTCToLocalDateAndTime(datetime, timezone = 'UTC') {
  const parsed = parse(datetime, 'UTC');
  return parsed ? toLocalDateAndTimeString(parsed.withTimeZone(timezone)) : undefined;
}

export function convertLocalDateAndTimeToUTC(date, time, localzone = 'UTC') {
  const parsed = parseLocalDateAndTime(date, time, localzone, 'UTC');
  return parsed ? toString(parsed) : undefined;
}

export function toUnix(datetime) {
  if (!datetime) return undefined;
  const timestamp = typeof datetime === 'string' ? parse(datetime) : datetime;
  return dateFnsGetUnixTime(timestamp);
}

export function fromUnix(seconds, timezone = 'UTC') {
  if (seconds == null) return undefined;
  return dateFnsFromUnixTime(seconds, { in: tz(timezone) });
}

export function parse(datetime, timezone = 'UTC') {
  if (!datetime) return undefined;
  if (typeof datetime === 'string') {
    return dateFnsParseISO(datetime, { in: tz(timezone) });
  }
  return TZDate.tz(timezone, datetime);
}

export function parseLocal(datetime, localzone = 'UTC', timezone = 'UTC') {
  const parsed = parse(datetime, localzone);
  return parsed ? parsed.withTimeZone(timezone) : undefined;
}

export function parseLocalDateAndTime(date, time, localzone = 'UTC', timezone = 'UTC') {
  if (!date || !time) return undefined;
  return parseLocal(`${date}T${time}`, localzone, timezone);
}

// You can also use all formatting options from date-fns: https://date-fns.org/v4.4.0/docs/format
export function format(datetime, pattern = 'utc', timezone) {
  if (!datetime) return undefined;
  const timestamp = typeof datetime === 'string' ? parse(datetime, timezone) : datetime;
  if (pattern === null || pattern === 'utc') {
    return dateFnsFormatISO(timestamp, { in: tz('UTC') });
  }

  const targetZone = timezone || timestamp.timeZone || 'UTC';
  return dateFnsFormat(timestamp, FORMAT_PRESETS[pattern] || pattern, { in: tz(targetZone) });
}
