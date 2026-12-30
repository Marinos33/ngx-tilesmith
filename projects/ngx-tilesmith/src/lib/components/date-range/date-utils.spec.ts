import { addMonths, firstDayOfWeek, formatDate, parseDate } from './date-utils';

describe('date-range date utils', () => {
    const christmas = new Date(2026, 11, 25);

    it('reads a date in the order of the locale, with any separator', () => {
        expect(parseDate('12/25/2026', 'en-US')).toEqual(christmas);
        expect(parseDate('25/12/2026', 'fr-FR')).toEqual(christmas);
        expect(parseDate('25.12.26', 'de-DE')).toEqual(christmas);
        expect(parseDate('2026-12-25', 'fr-FR')).toEqual(christmas);
    });

    it('reads back what it writes, whatever the locale', () => {
        for (const locale of ['en-US', 'en-GB', 'fr-FR', 'de-DE', 'ja-JP', 'ko-KR', 'nl-BE', 'ar-EG', 'th-TH', 'fa-IR', 'hu-HU']) {
            expect(parseDate(formatDate(christmas, locale), locale)).withContext(locale).toEqual(christmas);
        }
    });

    it('refuses what is not a real date', () => {
        for (const text of ['', 'tomorrow', '12/2026', '31/02/2026', '0/1/2026', '25/13/2026']) {
            expect(parseDate(text, 'fr-FR')).withContext(text).toBeNull();
        }
    });

    it('keeps the end of the month when the next one is shorter', () => {
        expect(addMonths(new Date(2026, 0, 31), 1)).toEqual(new Date(2026, 1, 28));
        expect(addMonths(new Date(2028, 1, 29), 12)).toEqual(new Date(2029, 1, 28));
        expect(addMonths(new Date(2026, 0, 15), -1)).toEqual(new Date(2025, 11, 15));
    });

    it('starts the week on the day of the locale', () => {
        expect(firstDayOfWeek('en-US')).toBe(0);
        expect(firstDayOfWeek('fr-FR')).toBe(1);
    });
});
