import type { MouseEvent } from 'react';
import { FiBell, FiPlus } from 'react-icons/fi';
import type { CalendarEvent, CalendarTag } from '../calendarEvents';
import type { CalendarDisplayItem, CalendarStyle, ContextMenuState } from '../calendarTypes';
import {
  enabledEventTags,
  eventTagStyle,
  formatDate,
  formatEventTime,
  readingTagStyle,
} from '../calendarUtils';

type CalendarAgendaProps = {
  selectedDate: Date;
  items: CalendarDisplayItem[];
  tags: CalendarTag[];
  storageError: string;
  onAddEvent: () => void;
  onEditEvent: (event: CalendarEvent) => void;
  onShowContextMenu: (
    event: MouseEvent,
    date: Date,
    details?: Partial<ContextMenuState>,
  ) => void;
};

const CalendarAgenda = ({
  selectedDate,
  items,
  tags,
  storageError,
  onAddEvent,
  onEditEvent,
  onShowContextMenu,
}: CalendarAgendaProps) => (
  <section className="calendar-agenda" aria-labelledby="calendar-agenda-title">
    <div className="calendar-agenda-header">
      <div>
        <p className="eyebrow">Your schedule</p>
        <h2 id="calendar-agenda-title">{formatDate(selectedDate, { weekday: 'long', month: 'long', day: 'numeric' })}</h2>
      </div>
      <button className="button calendar-agenda-add" type="button" onClick={onAddEvent} disabled={Boolean(storageError)}>
        <FiPlus aria-hidden="true" />
        Add event
      </button>
    </div>
    {storageError && <p className="calendar-error" role="alert">{storageError}</p>}
    {items.length === 0 ? (
      <p className="calendar-empty-agenda">No events or readings for this date.</p>
    ) : (
      <ul className="calendar-event-list">
        {items.map((item) => {
          if (item.kind === 'event') {
            const event = item.event;
            return (
              <li key={`event-${event.id}`}>
                <button
                  className="calendar-event-card"
                  type="button"
                  style={eventTagStyle(event, tags)}
                  onClick={() => onEditEvent(event)}
                  onContextMenu={(mouseEvent) => onShowContextMenu(mouseEvent, selectedDate, { event })}
                >
                  <span className="calendar-event-time">{formatEventTime(event)}</span>
                  <span className="calendar-event-copy">
                    <strong>{event.title}</strong>
                    {event.description && <span>{event.description}</span>}
                    {enabledEventTags(event, tags).length > 0 && (
                      <span className="calendar-event-tags">
                        {enabledEventTags(event, tags).map((tag) => (
                          <span
                            className="calendar-event-tag"
                            key={tag.id}
                            style={{ '--calendar-tag-color': tag.color } as CalendarStyle}
                          >
                            {tag.label}
                          </span>
                        ))}
                      </span>
                    )}
                    {(event.isAlarmed || event.reminders.length > 0) && (
                      <span className="calendar-event-reminders">
                        <FiBell aria-hidden="true" />
                        {event.isAlarmed && 'Event alarm'}
                        {event.isAlarmed && event.reminders.length > 0 && ' · '}
                        {event.reminders.length > 0 && `${event.reminders.length} reminder${event.reminders.length === 1 ? '' : 's'}`}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          }

          if (item.kind === 'blood-pressure') {
            const reading = item.reading;
            return (
              <li key={`blood-pressure-${reading.id}`}>
                <div className="calendar-reading-card" style={readingTagStyle('blood-pressure', tags)}>
                  <span className="calendar-event-time">{reading.time || 'Time unknown'}</span>
                  <span className="calendar-event-copy">
                    <strong>Blood pressure</strong>
                    <span>
                      {reading.systolic}/{reading.diastolic} mmHg
                      {reading.pulse !== null && ` · ${reading.pulse} bpm`}
                    </span>
                  </span>
                </div>
              </li>
            );
          }

          const reading = item.reading;
          return (
            <li key={`blood-sugar-${reading.id}`}>
              <div className="calendar-reading-card" style={readingTagStyle('blood-sugar', tags)}>
                <span className="calendar-event-time">{reading.time || 'Time unknown'}</span>
                <span className="calendar-event-copy">
                  <strong>Blood sugar</strong>
                  <span>
                    {reading.glucose}
                    {reading.state && ` · ${reading.state}`}
                  </span>
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    )}
  </section>
);

export default CalendarAgenda;
