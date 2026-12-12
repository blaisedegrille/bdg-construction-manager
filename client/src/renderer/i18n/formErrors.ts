import i18next from 'i18next';
import { z } from 'zod';

/** Hungarian messages for every Zod schema, so shared contracts need no UI text. */
export function installFormErrors() {
  z.config({
    customError: (issue) => {
      switch (issue.code) {
        case 'too_small':
          return issue.origin === 'string' && Number(issue.minimum) > 1
            ? i18next.t('validation.tooShort', { min: Number(issue.minimum) })
            : i18next.t(issue.origin === 'string' ? 'validation.required' : 'validation.invalid');
        case 'too_big':
          return issue.origin === 'string'
            ? i18next.t('validation.tooLong', { max: Number(issue.maximum) })
            : i18next.t('validation.invalid');
        case 'invalid_type':
          return i18next.t(issue.input == null ? 'validation.required' : 'validation.invalid');
        case 'invalid_format':
          return i18next.t(issue.format === 'email' ? 'validation.email' : 'validation.invalid');
        case 'custom':
          return i18next.t(
            issue.params?.key === 'dateOrder' ? 'validation.dateOrder' : 'validation.invalid',
          );
        default:
          return i18next.t('validation.invalid');
      }
    },
  });
}
