import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { installFormErrors } from './i18n/formErrors';
import { hu } from './i18n/hu';

void i18next.use(initReactI18next).init({
  lng: 'hu',
  fallbackLng: 'hu',
  resources: { hu: { translation: hu } },
  interpolation: { escapeValue: false },
});

installFormErrors();
