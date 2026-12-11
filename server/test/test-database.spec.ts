import { expect, it } from 'vitest';
import { assertTestDatabase } from './test-database.js';

it('accepts a *_test database', () => {
  expect(assertTestDatabase('postgresql://u:p@localhost:5433/bdg_test')).toBe('bdg_test');
});

it.each(['bdg', 'bdg_test2', '', 'x%22_test', 'bdg?schema=a_test'])(
  'refuses database "%s"',
  (name) => {
    expect(() => assertTestDatabase(`postgresql://u:p@localhost:5433/${name}`)).toThrow(/Refusing/);
  },
);
