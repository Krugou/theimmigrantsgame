'use client';

import React from 'react';
import { I18nextProvider } from 'react-i18next';
import i18n from '../i18n';

/** Loads the translations in the browser. Importing `i18n` from the server layout does not. */
const I18nProvider = ({ children }: { children: React.ReactNode }) => (
  <I18nextProvider i18n={i18n}>{children}</I18nextProvider>
);

export default I18nProvider;
