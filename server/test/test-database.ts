/**
 * Tests delete data, so they may only ever touch a database named `*_test` (ADR-0005).
 * Returns the validated database name.
 */
export function assertTestDatabase(url: string): string {
  const name = decodeURIComponent(new URL(url).pathname.slice(1));
  if (!/^[a-z0-9_]+_test$/.test(name)) {
    throw new Error(`Refusing to run tests against database "${name}": its name must end in _test`);
  }
  return name;
}
