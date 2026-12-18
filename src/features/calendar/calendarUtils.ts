import type { CSSProperties } from 'react';
import type { BloodPressureReading } from '../blood-pressure/bloodPressureReadings';
import Ringtones from '../../shared/data/ringtones.json';
import {
  eventOccursOnDate,
  type CalendarEvent,
  type CalendarTag,
} from './calendarEvents';
import type { BloodSugarReading } from './calendarReadings';
import type { CalendarDisplayItem, CalendarReadingItem, EventDraft } from './calendarTypes';

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'An unexpected error occurred.';

export const DEFAULT_SCHEDULE_HEIGHT = 512;
export const MIN_SCHEDULE_HEIGHT = 240;
export const MAX_SCHEDULE_HEIGHT = 2200;
export const DEFAULT_SLOT_HEIGHT_REM = 1.35;
export const MIN_ZOOM_PERCENT = 25;
export const MAX_ZOOM_PERCENT = 300;
export const ZOOM_STEP_PERCENT = 25;

export const weekdayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const monthNames = Array.from({ length: 12 }, (_, month) =>
  new Intl.DateTimeFormat(undefined, { month: 'long' }).format(new Date(2024, month, 1)),
);
export const timeSlots = Array.from({ length: 24 * 4 }, (_, index) => {
  const hour = Math.floor(index / 4);
  const minute = (index % 4) * 15;

  return {
    hour,
    minute,
    line: minute === 0 ? 'hour' : minute === 30 ? 'half' : 'quarter',
  } as const;
});

export const startOfWeek = (date: Date) => {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceMonday = (result.getDay() + 6) % 7;
  result.setDate(result.getDate() - daysSinceMonday);
  return result;
};

export const getMonthDates = (year: number, month: number) => {
  const firstDay = new Date(year, month, 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const firstCell = new Date(year, month, 1 - offset);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(firstCell);
    date.setDate(firstCell.getDate() + index);
    return date;
  });
};

export const sameDate = (first: Date, second: Date) =>
  first.getFullYear() === second.getFullYear() &&
  first.getMonth() === second.getMonth() &&
  first.getDate() === second.getDate();

export const dateInMonth = (year: number, month: number, day: number) => {
  const lastDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(day, lastDay));
};

export const formatDate = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(undefined, options).format(date);

export const toDateInputValue = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const toDateTimeInputValue = (date: Date) =>
  `${toDateInputValue(date)}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

export const getDateTimeFromStart = (value: string, isAllDay: boolean) =>
  new Date(isAllDay ? `${value}T09:00` : value);

export const isEventStartInPast = (from: string, isAllDay: boolean, now = new Date()) => {
  if (isAllDay) return from < toDateInputValue(now);

  const startTime = new Date(from).getTime();
  const currentMinute = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    now.getHours(),
    now.getMinutes(),
  ).getTime();
  return Number.isFinite(startTime) && startTime < currentMinute;
};

export const createEventDraft = (
  date: Date,
  time?: { hour: number; minute: number },
): EventDraft => {
  const start = new Date(date);
  if (time) {
    start.setHours(time.hour, time.minute, 0, 0);
  } else {
    const now = new Date();
    start.setHours(now.getHours(), now.getMinutes(), 0, 0);
  }
  const end = new Date(start.getTime() + 60 * 60 * 1000);

  return {
    title: '',
    description: '',
    isAllDay: false,
    from: toDateTimeInputValue(start),
    to: toDateTimeInputValue(end),
    isAlarmed: false,
    alarm: Ringtones.ringtones.Departure,
    reminders: [],
    tags: [],
  };
};

export const getTimedEventPosition = (event: CalendarEvent, date: string, slotHeightRem: number) => {
  const dayStart = new Date(`${date}T00:00`);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);
  const eventStart = new Date(event.from);
  const eventEnd = new Date(event.to);
  const visibleStart = Math.max(eventStart.getTime(), dayStart.getTime());
  const visibleEnd = Math.min(eventEnd.getTime(), dayEnd.getTime());

  if (!Number.isFinite(visibleStart) || !Number.isFinite(visibleEnd) || visibleEnd <= visibleStart) return null;

  const startMinutes = (visibleStart - dayStart.getTime()) / 60000;
  const endMinutes = (visibleEnd - dayStart.getTime()) / 60000;
  return {
    top: (startMinutes / 15) * slotHeightRem,
    height: Math.max(((endMinutes - startMinutes) / 15) * slotHeightRem, slotHeightRem),
    startMinutes,
    endMinutes,
    startLabel: `${String(Math.floor(startMinutes / 60)).padStart(2, '0')}:${String(Math.floor(startMinutes % 60)).padStart(2, '0')}`,
    endLabel: `${String(Math.floor(endMinutes / 60) % 24).padStart(2, '0')}:${String(Math.floor(endMinutes % 60)).padStart(2, '0')}`,
  };
};

export const formatEventTime = (event: CalendarEvent) => {
  if (event.isAllDay) return 'All day';

  const start = new Date(event.from);
  const end = new Date(event.to);
  return `${formatDate(start, { hour: '2-digit', minute: '2-digit' })}–${formatDate(end, { hour: '2-digit', minute: '2-digit' })}`;
};

export const getCalendarItemsForDate = (
  dateValue: string,
  events: CalendarEvent[],
  tags: CalendarTag[],
  bloodPressureReadings: BloodPressureReading[],
  bloodSugarReadings: BloodSugarReading[],
): CalendarDisplayItem[] => [
  ...events
    .filter((event) =>
      (event.tags.length === 0 || event.tags.some((tagId) => tags.some((tag) => tag.id === tagId && tag.enabled))) &&
      eventOccursOnDate(event, dateValue),
    )
    .map((event) => ({
      kind: 'event' as const,
      id: event.id,
      sortTime: event.isAllDay ? '00:00' : event.from.slice(11, 16),
      event,
    })),
  ...(tags.some((tag) => tag.id === 'blood-pressure' && tag.enabled)
    ? bloodPressureReadings
        .filter((reading) => reading.date === dateValue)
        .map((reading) => ({
          kind: 'blood-pressure' as const,
          id: reading.id,
          sortTime: reading.time,
          reading,
        }))
    : []),
  ...(tags.some((tag) => tag.id === 'blood-sugar' && tag.enabled)
    ? bloodSugarReadings
        .filter((reading) => reading.date === dateValue)
        .map((reading) => ({
          kind: 'blood-sugar' as const,
          id: reading.id,
          sortTime: reading.time,
          reading,
        }))
    : []),
].sort((first, second) => first.sortTime.localeCompare(second.sortTime));

export const isTimedReadingItem = (
  item: CalendarDisplayItem,
): item is CalendarReadingItem =>
  item.kind !== 'event' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(item.sortTime);

export const calendarItemLabel = (item: CalendarDisplayItem) => {
  if (item.kind === 'event') return item.event.title;
  if (item.kind === 'blood-pressure') {
    return `BP ${item.reading.systolic}/${item.reading.diastolic}`;
  }
  return `Sugar ${item.reading.glucose}`;
};

export const calendarItemDescription = (
  item: CalendarReadingItem,
) => {
  if (item.kind === 'blood-pressure') {
    return `Blood pressure ${item.reading.systolic} over ${item.reading.diastolic} mmHg at ${item.reading.time || 'unknown time'}`;
  }
  return `Blood sugar ${item.reading.glucose}${item.reading.time ? ` at ${item.reading.time}` : ''}`;
};

export const visibleEventTags = (event: CalendarEvent, tags: CalendarTag[]) =>
  event.tags
    .map((tagId) => tags.find((tag) => tag.id === tagId))
    .filter((tag): tag is CalendarTag => tag !== undefined);

export const enabledEventTags = (event: CalendarEvent, tags: CalendarTag[]) =>
  visibleEventTags(event, tags).filter((tag) => tag.enabled);

export const eventTagStyle = (event: CalendarEvent, tags: CalendarTag[]): CSSProperties => {
  const tag = enabledEventTags(event, tags)[0] ?? visibleEventTags(event, tags)[0];
  return { '--calendar-event-color': tag?.color ?? 'var(--primary)' } as CSSProperties;
};

export const readingTagStyle = (tagId: string, tags: CalendarTag[]): CSSProperties => {
  const tag = tags.find((item) => item.id === tagId);
  return { '--calendar-event-color': tag?.color ?? 'var(--primary)' } as CSSProperties;
};
