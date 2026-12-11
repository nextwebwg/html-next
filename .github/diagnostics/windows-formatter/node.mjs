import { writeFileSync } from 'node:fs';
import { release, version } from 'node:os';

const clock = new Date('2024-02-29T12:34:56.789Z');
const midnight = new Date('2024-02-29T00:34:56.789Z');
const cycles = Object.fromEntries(['h11', 'h12', 'h23', 'h24'].map(hourCycle => {
  const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'UTC', hourCycle });
  return [hourCycle, { resolved: date.resolvedOptions(), noon: date.formatToParts(clock), midnight: date.formatToParts(midnight) }];
}));
const names = ['long', 'short', 'narrow'].flatMap(style => ['dialect', 'standard'].map(languageDisplay => {
  const language = new Intl.DisplayNames('en-US', { type: 'language', style, languageDisplay });
  return { style, languageDisplay, values: ['en-US', 'zh-Hant', 'fr-CA', 'en-BU'].map(code => [code, language.of(code)]) };
}));
const calendar = new Intl.DisplayNames('en-US', { type: 'calendar' });
const duration = { years: 1, months: 2, weeks: 3, days: 4, hours: 5, minutes: 6, seconds: 7, milliseconds: 123, microseconds: 456, nanoseconds: 789 };
const narrow = typeof Intl.DurationFormat === 'function' ? new Intl.DurationFormat('de-DE', { style: 'narrow' }) : null;
writeFileSync(process.argv[2], JSON.stringify({
  execPath: process.execPath, platform: process.platform, architecture: process.arch,
  osRelease: release(), osVersion: version(), versions: process.versions,
  icuSettings: { dataDirectorySet: Boolean(process.env.NODE_ICU_DATA), nodeOptionsSet: Boolean(process.env.NODE_OPTIONS) },
  cycles, names, calendar: calendar.of('islamic-civil'),
  duration: narrow ? { text: narrow.format(duration), parts: narrow.formatToParts(duration) } : null,
}));
