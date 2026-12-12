import { expect, it } from 'vitest';
import { formatDate, formatMoney } from './format';

const plain = (text: string) => text.replace(/\s/g, ' ');

it('formats Forint without decimals and Euro from cents', () => {
  expect(plain(formatMoney(4_500_000, 'HUF'))).toBe('4 500 000 Ft');
  expect(plain(formatMoney(123_45, 'EUR'))).toBe('123,45 EUR');
});

it('formats a calendar day', () => {
  expect(plain(formatDate('2027-01-10'))).toBe('2027. jan. 10.');
});
