import { readStoredData, writeStoredData } from '../../shared/data/dataStore';

export type CalendarEvent = {
  id: string;
  title: string;
  description: string;
  isAllDay: boolean;
  from: string;
  to: string;
  tags: string[];
  isAlarmed: boolean;
  alarm: string;
  reminders: string[];
};

export type CalendarTag = {
  id: string;
  label: string;
  color: string;
  enabled: boolean;
  isBuiltIn: boolean;
};

export const CALENDAR_EVENTS_STORAGE_KEY = 'calendar-events';
export const CALENDAR_TAGS_STORAGE_KEY = 'calendar-tags';

const defaultCalendarTags: CalendarTag[] = [
  { id: 'blood-pressure', label: 'Blood pressure', color: '#d9544d', enabled: true, isBuiltIn: true },
  { id: 'meal', label: 'Meal', color: '#d99b24', enabled: true, isBuiltIn: true },
  { id: 'blood-sugar', label: 'Blood sugar', color: '#4385df', enabled: true, isBuiltIn: true },
];

export const getDefaultCalendarTags = (): CalendarTag[] =>
  defaultCalendarTags.map((tag) => ({ ...tag }));

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

export const isCalendarEvent = (value: unknown): value is CalendarEvent => {
  if (typeof value !== 'object' || value === null) return false;
  const event = value as Record<string, unknown>;

  return (
    typeof event.id === 'string' &&
    typeof event.title === 'string' &&
    typeof event.description === 'string' &&
    typeof event.isAllDay === 'boolean' &&
    typeof event.from === 'string' &&
    typeof event.to === 'string' &&
    isStringArray(event.tags) &&
    typeof event.isAlarmed === 'boolean' &&
    typeof event.alarm === 'string' &&
    isStringArray(event.reminders)
  );
};

export const readCalendarEvents = (): CalendarEvent[] => {
  const parsedEvents = readStoredData<unknown[]>(CALENDAR_EVENTS_STORAGE_KEY, []);

  if (!Array.isArray(parsedEvents) || !parsedEvents.every(isCalendarEvent)) {
    throw new Error('Saved calendar events could not be read. The stored data has an unexpected format.');
  }

  return parsedEvents;
};

export const saveCalendarEvents = (events: CalendarEvent[]) => {
  return writeStoredData(CALENDAR_EVENTS_STORAGE_KEY, events);
};

const isCalendarTag = (value: unknown): value is CalendarTag => {
  if (typeof value !== 'object' || value === null) return false;
  const tag = value as Record<string, unknown>;

  return (
    typeof tag.id === 'string' &&
    typeof tag.label === 'string' &&
    typeof tag.color === 'string' &&
    /^#[\da-f]{6}$/i.test(tag.color) &&
    typeof tag.enabled === 'boolean' &&
    typeof tag.isBuiltIn === 'boolean'
  );
};

export const readCalendarTags = (): CalendarTag[] => {
  const parsedTags = readStoredData<unknown[]>(CALENDAR_TAGS_STORAGE_KEY, getDefaultCalendarTags());

  if (!Array.isArray(parsedTags) || !parsedTags.every(isCalendarTag)) {
    throw new Error('Saved calendar tags could not be read. The stored data has an unexpected format.');
  }

  const storedTagsById = new Map(
    parsedTags.map((tag) => [tag.id, tag] as const),
  );
  const builtInIds = new Set(defaultCalendarTags.map((tag) => tag.id));

  return [
    ...defaultCalendarTags.map((tag) => storedTagsById.get(tag.id) ?? { ...tag }),
    ...parsedTags.filter((tag) => !tag.isBuiltIn && !builtInIds.has(tag.id)),
  ];
};

export const saveCalendarTags = (tags: CalendarTag[]) => {
  return writeStoredData(CALENDAR_TAGS_STORAGE_KEY, tags);
};

export const getEventStartDate = (event: CalendarEvent) => event.from.slice(0, 10);
export const getEventEndDate = (event: CalendarEvent) => event.to.slice(0, 10);

export const eventOccursOnDate = (event: CalendarEvent, date: string) =>
  getEventStartDate(event) <= date && getEventEndDate(event) >= date;

export const getEventStartAlarmTime = (event: CalendarEvent) =>
  event.isAllDay ? `${getEventStartDate(event)}T09:00` : event.from;
