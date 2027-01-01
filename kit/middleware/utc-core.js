export function assertUtcTimezone(timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  if (timeZone !== 'UTC' && timeZone !== 'Etc/UTC') {
    throw new Error(`astro-kit requires the server timezone to be UTC (got "${timeZone}"). Start Node with TZ=UTC.`);
  }
}
