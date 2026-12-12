/** Formats an integer amount in the currency's minor unit. */
export function formatMoney(amount: number, currency: string): string {
  const format = new Intl.NumberFormat('hu-HU', {
    style: 'currency',
    currency,
    // ISO 4217 gives HUF two decimals, but fillér no longer exist.
    ...(currency === 'HUF' && { maximumFractionDigits: 0 }),
  });
  return format.format(amount / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 0));
}

/** Formats a calendar day (`YYYY-MM-DD`) without shifting it by time zone. */
export const formatDate = (day: string) =>
  new Intl.DateTimeFormat('hu-HU', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(day));

export const formatPeriod = (start: string | null, end: string | null) =>
  start || end
    ? `${start ? formatDate(start) : '?'} – ${end ? formatDate(end) : '?'}`
    : '–';

/** Today as `YYYY-MM-DD` in the user's time zone. */
export const today = () => new Date().toLocaleDateString('sv-SE');

export const formatDateTime = (instant: string) =>
  new Intl.DateTimeFormat('hu-HU', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(instant),
  );

export const formatNumber = (value: number) =>
  new Intl.NumberFormat('hu-HU', { maximumFractionDigits: 2 }).format(value);

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kilobytes = bytes / 1024;
  return kilobytes < 1024
    ? `${formatNumber(Math.round(kilobytes))} KB`
    : `${formatNumber(Math.round(kilobytes / 102.4) / 10)} MB`;
}
