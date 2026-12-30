import localeDeDe from '@angular/common/locales/de';
import localeEnUs from '@angular/common/locales/en';
import localeEnGb from '@angular/common/locales/en-GB';
import localeFrFr from '@angular/common/locales/fr';
import localeFrBe from '@angular/common/locales/fr-BE';
import localeNlNl from '@angular/common/locales/nl';
import localeNlBe from '@angular/common/locales/nl-BE';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { registerLocaleData } from '@angular/common';
import { provideTilesmithIcons } from 'ngx-tilesmith';
import { routes } from './app.routes';

// Register all supported locales
const locales = [
  { data: localeFrBe, id: 'fr-BE' },
  { data: localeFrFr, id: 'fr-FR' },
  { data: localeFrFr, id: 'fr' },
  { data: localeNlBe, id: 'nl-BE' },
  { data: localeNlBe, id: 'nl' },
  { data: localeNlNl, id: 'nl-NL' },
  { data: localeEnUs, id: 'en-US' },
  { data: localeEnGb, id: 'en-GB' },
  { data: localeEnUs, id: 'en' },
  { data: localeDeDe, id: 'de-DE' },
];

locales.forEach((locale) => registerLocaleData(locale.data, locale.id));

let browserLocale = navigator.language || 'en-US';

// English when the browser's locale is not in the list.
if (!locales.find((l) => l.id === browserLocale)) {
  browserLocale = 'en-US';
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(routes),
    { provide: LOCALE_ID, useValue: browserLocale },
    // The demo pages use icon names the library does not draw itself.
    provideTilesmithIcons({ fontClass: 'material-icons-outlined' }),
  ]
};
