import type { CSSProperties } from 'react';
import type { BloodPressureReading } from '../blood-pressure/bloodPressureReadings';
import type { BloodSugarReading } from './calendarReadings';
import type { CalendarEvent, CalendarTag } from './calendarEvents';

export type CalendarView = 'day' | 'week' | 'month' | 'year';
export type ScheduleMode = 'scroll' | 'resize';
export type EventDraft = Omit<CalendarEvent, 'id'>;
export type TagDraft = Pick<CalendarTag, 'label' | 'color'>;
export type CalendarStyle = CSSProperties & { [key: `--${string}`]: string | number };

export type ContextMenuState = {
  x: number;
  y: number;
  date: Date;
  time?: { hour: number; minute: number };
  event?: CalendarEvent;
  tag?: CalendarTag;
};

export type CalendarDisplayItem =
  | { kind: 'event'; id: string; sortTime: string; event: CalendarEvent }
  | { kind: 'blood-pressure'; id: string; sortTime: string; reading: BloodPressureReading }
  | { kind: 'blood-sugar'; id: string; sortTime: string; reading: BloodSugarReading };

export type CalendarReadingItem = Extract<
  CalendarDisplayItem,
  { kind: 'blood-pressure' | 'blood-sugar' }
>;
