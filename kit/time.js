import {
  sub as dateFnsSub,
  format as dateFnsFormat,
  formatISO as dateFnsFormatISO,
  startOfDay as dateFnsStartOfDay,
  getUnixTime as dateFnsGetUnixTime,
  fromUnixTime as dateFnsFromUnixTime } from 'date-fns';
import { TZDate, tzOffset } from '@date-fns/tz';

export const TimeZones = [
  'US/Eastern', // UTC-5:00
  'US/Central', // UTC-6:00
  'US/Mountain', // UTC-7:00
  'US/Arizona', // UTC-7:00 (no DST)
  'US/Pacific', // UTC-8:00
  'US/Alaska', // UTC-9:00
  'US/Hawaii', // UTC-10:00 (no DST)
];

export const DefaultTimeZone = TimeZones[0];

export function now(timezone = 'UTC') {
  return TZDate.tz(timezone);
};

export function nowString(timezone) {
  return toString(now(timezone));
};

export function nowLocalString(timezone) {
  return toLocalString(now(timezone));
}

export function today(timezone = 'UTC') {
  return dateFnsStartOfDay(now(timezone));
};

export function todayString(timezone) {
  return format(today(timezone), 'dateonly-local');
}

export function clockString(timezone) {
  return format(now(timezone), 'timeonly-local');
}

export function toString(datetime) {
  return datetime && format(datetime, 'utc');
};

export function toLocalString(datetime) {
  return datetime && format(datetime, 'datetime-local');
};

export function toLocalDateAndTimeString(datetime) {
  const datetimeLocal = toLocalString(datetime);
  return datetimeLocal.split('T');
}

export function convertLocalToUTC(datetime, localzone = 'UTC') {
  const parsed = parseLocal(datetime, localzone, 'UTC');
  return toString(parsed);
}

export function convertUTCToLocal(datetime, timezone = 'UTC') {
  const parsed = parse(datetime, 'UTC');
  return toLocalString(parsed.withTimeZone(timezone));
}

export function convertUTCToLocalDateAndTime(datetime, timezone = 'UTC') {
  const parsed = parse(datetime, 'UTC');
  return toLocalDateAndTimeString(parsed.withTimeZone(timezone));
}

export function convertLocalDateAndTimeToUTC(date, time, localzone = 'UTC') {
  const parsed = parseLocalDateAndTime(date, time, localzone, 'UTC');
  return toString(parsed);
}

export function toUnix(datetime) {
  return datetime && dateFnsGetUnixTime(datetime.withTimeZone('UTC'));
};

export function fromUnix(seconds, timezone = 'UTC') {
  return seconds && TZDate.tz('UTC', dateFnsFromUnixTime(seconds)).withTimeZone(timezone);
};

export function parse(datetime, timezone = 'UTC') {
  return datetime && TZDate.tz(timezone, datetime);
};

export function parseLocal(datetime, localzone = 'UTC', timezone = 'UTC') {
  const parsed = parse(datetime);
  const offset = tzOffset(localzone, parsed);
  return dateFnsSub(parsed, { minutes: offset }).withTimeZone(timezone);
};

export function parseLocalDateAndTime(date, time, localzone = 'UTC', timezone = 'UTC') {
  const datetime = [date, time].join('T');
  return parseLocal(datetime, localzone, timezone);
};

// You can also use all formatting options from date-fns: https://date-fns.org/v4.1.0/docs/format
export function format(datetime, pattern = 'utc', timezone) {
  let timestamp = typeof datetime === 'string' ? parse(datetime) : datetime;
  if (pattern === null || pattern === 'utc') return dateFnsFormatISO(timestamp.withTimeZone('UTC'));

  const presets = {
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

  return datetime && dateFnsFormat(timestamp.withTimeZone(timezone || timestamp.timeZone || 'UTC'), (presets[pattern] || pattern));
}
