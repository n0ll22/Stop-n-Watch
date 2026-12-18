import { readStoredData, writeStoredData } from '../../shared/data/dataStore';

export type Alarm = {
  id: string;
  title: string;
  time: string;
  weekdays: number[];
  ringtone: string;
  enabled: boolean;
};

export const ALARMS_STORAGE_KEY = 'scheduled-alarms';

export const ALARM_WEEKDAYS = [
  { value: 1, shortLabel: 'Mon', label: 'Monday' },
  { value: 2, shortLabel: 'Tue', label: 'Tuesday' },
  { value: 3, shortLabel: 'Wed', label: 'Wednesday' },
  { value: 4, shortLabel: 'Thu', label: 'Thursday' },
  { value: 5, shortLabel: 'Fri', label: 'Friday' },
  { value: 6, shortLabel: 'Sat', label: 'Saturday' },
  { value: 0, shortLabel: 'Sun', label: 'Sunday' },
] as const;

const isAlarm = (value: unknown): value is Alarm => {
  if (typeof value !== 'object' || value === null) return false;
  const alarm = value as Record<string, unknown>;
  if (!Array.isArray(alarm.weekdays)) return false;

  return (
    typeof alarm.id === 'string' &&
    typeof alarm.title === 'string' &&
    alarm.title.trim().length > 0 &&
    typeof alarm.time === 'string' &&
    /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(alarm.time) &&
    alarm.weekdays.length > 0 &&
    alarm.weekdays.every((day) => Number.isInteger(day) && day >= 0 && day <= 6) &&
    new Set(alarm.weekdays).size === alarm.weekdays.length &&
    typeof alarm.ringtone === 'string' &&
    typeof alarm.enabled === 'boolean'
  );
};

export const readAlarms = (): Alarm[] => {
  const parsedAlarms = readStoredData<unknown[]>(ALARMS_STORAGE_KEY, []);

  if (!Array.isArray(parsedAlarms) || !parsedAlarms.every(isAlarm)) {
    throw new Error('Saved alarms have an unexpected format.');
  }

  return parsedAlarms;
};

export const saveAlarms = (alarms: Alarm[]) =>
  writeStoredData(ALARMS_STORAGE_KEY, alarms);
