import type { TFunction } from 'i18next';

/**
 * Maps API day names (English) to translation keys
 * Used when the API returns English day names but UI needs translated display.
 * Namespaced because callers pass a t bound to their own namespace (e.g. groups).
 */
const DAY_TO_KEY: Record<string, string> = {
  Monday: 'dashboard:days.monday',
  Tuesday: 'dashboard:days.tuesday',
  Wednesday: 'dashboard:days.wednesday',
  Thursday: 'dashboard:days.thursday',
  Friday: 'dashboard:days.friday',
  Saturday: 'dashboard:days.saturday',
  Sunday: 'dashboard:days.sunday',
};

/** Convert English day name to translated display name */
export function translateDay(day: string, t: TFunction): string {
  return t(DAY_TO_KEY[day] || day);
}

/** Get all days as { apiName, displayName } using dashboard namespace */
export function getTranslatedDays(t: TFunction) {
  return [
    { api: 'Monday', label: t('dashboard:days.monday') },
    { api: 'Tuesday', label: t('dashboard:days.tuesday') },
    { api: 'Wednesday', label: t('dashboard:days.wednesday') },
    { api: 'Thursday', label: t('dashboard:days.thursday') },
    { api: 'Friday', label: t('dashboard:days.friday') },
    { api: 'Saturday', label: t('dashboard:days.saturday') },
    { api: 'Sunday', label: t('dashboard:days.sunday') },
  ];
}
