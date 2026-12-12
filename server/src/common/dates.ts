/** `@db.Date` columns are midnight UTC; the API speaks `YYYY-MM-DD`. */
export const toDate = (value: string | null) => (value === null ? null : new Date(value));

export function fromDate(value: Date): string;
export function fromDate(value: Date | null): string | null;
export function fromDate(value: Date | null) {
  return value?.toISOString().slice(0, 10) ?? null;
}
