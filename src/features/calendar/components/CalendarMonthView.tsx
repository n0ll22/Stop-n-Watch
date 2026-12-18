import type { MouseEvent } from 'react';
import type { BloodPressureReading } from '../../blood-pressure/bloodPressureReadings';
import type { CalendarEvent, CalendarTag } from '../calendarEvents';
import type { BloodSugarReading } from '../calendarReadings';
import type { ContextMenuState } from '../calendarTypes';
import {
  calendarItemDescription,
  calendarItemLabel,
  dateInMonth,
  eventTagStyle,
  formatDate,
  getCalendarItemsForDate,
  getMonthDates,
  monthNames,
  readingTagStyle,
  sameDate,
  toDateInputValue,
  weekdayNames,
} from '../calendarUtils';

type CalendarMonthViewProps = {
  view: 'month' | 'year';
  selectedDate: Date;
  today: Date;
  visibleEvents: CalendarEvent[];
  tags: CalendarTag[];
  bloodPressureReadings: BloodPressureReading[];
  bloodSugarReadings: BloodSugarReading[];
  onSelectDate: (date: Date) => void;
  onSelectMonth: (month: number) => void;
  onShowContextMenu: (
    event: MouseEvent,
    date: Date,
    details?: Partial<ContextMenuState>,
  ) => void;
  onEditEvent: (event: CalendarEvent) => void;
};

const CalendarMonthView = ({
  view,
  selectedDate,
  today,
  visibleEvents,
  tags,
  bloodPressureReadings,
  bloodSugarReadings,
  onSelectDate,
  onSelectMonth,
  onShowContextMenu,
  onEditEvent,
}: CalendarMonthViewProps) => {
  const year = selectedDate.getFullYear();
  const month = selectedDate.getMonth();

  if (view === 'year') {
    return (
      <div className="calendar-year-grid" aria-label={`${year} months`}>
        {monthNames.map((name, monthIndex) => {
          const monthStart = `${year}-${String(monthIndex + 1).padStart(2, '0')}-01`;
          const monthEnd = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(new Date(year, monthIndex + 1, 0).getDate()).padStart(2, '0')}`;
          const eventCount = visibleEvents.filter((event) =>
            event.from.slice(0, 10) <= monthEnd && event.to.slice(0, 10) >= monthStart,
          ).length;
          const readingCount =
            (tags.some((tag) => tag.id === 'blood-pressure' && tag.enabled)
              ? bloodPressureReadings.filter((reading) => reading.date >= monthStart && reading.date <= monthEnd).length
              : 0) +
            (tags.some((tag) => tag.id === 'blood-sugar' && tag.enabled)
              ? bloodSugarReadings.filter((reading) => reading.date >= monthStart && reading.date <= monthEnd).length
              : 0);
          const itemCount = eventCount + readingCount;

          return (
            <button
              className={`calendar-month-tile${monthIndex === month ? ' is-selected' : ''}`}
              type="button"
              key={name}
              onContextMenu={(event) => onShowContextMenu(event, dateInMonth(year, monthIndex, selectedDate.getDate()))}
              onClick={() => onSelectMonth(monthIndex)}
            >
              <span>{name}</span>
              <span className="calendar-month-tile-count">
                {itemCount} item{itemCount === 1 ? '' : 's'} · {new Date(year, monthIndex + 1, 0).getDate()} days
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  const visibleDates = getMonthDates(year, month);

  return (
    <div className={`calendar-grid calendar-grid--${view}`} aria-label={`${view} view`}>
      <div className="calendar-weekdays">
        {weekdayNames.map((weekday) => (
          <span className="calendar-weekday" key={weekday}>{weekday}</span>
        ))}
      </div>
      <div className="calendar-date-grid">
        {visibleDates.map((date) => {
          const isCurrentMonth = date.getMonth() === month;
          const isSelected = sameDate(date, selectedDate);
          const isToday = sameDate(date, today);
          const calendarItems = getCalendarItemsForDate(
            toDateInputValue(date),
            visibleEvents,
            tags,
            bloodPressureReadings,
            bloodSugarReadings,
          );

          return (
            <div
              className={[
                'calendar-date',
                view === 'month' && !isCurrentMonth ? 'is-outside-month' : '',
                isSelected ? 'is-selected' : '',
                isToday ? 'is-today' : '',
              ].filter(Boolean).join(' ')}
              key={`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`}
              onClick={() => onSelectDate(date)}
              onContextMenu={(event) => onShowContextMenu(event, date)}
            >
              <button
                className="calendar-date-select"
                type="button"
                aria-label={formatDate(date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                aria-pressed={isSelected}
              >
                <span className="calendar-date-number">{date.getDate()}</span>
              </button>
              {calendarItems.length > 0 && (
                <span className="calendar-date-events">
                  {calendarItems.slice(0, 2).map((item) => {
                    if (item.kind === 'event') {
                      return (
                        <button
                          className="calendar-date-event"
                          type="button"
                          key={`event-${item.id}`}
                          aria-label={`Edit ${item.event.title}`}
                          style={eventTagStyle(item.event, tags)}
                          onClick={() => onEditEvent(item.event)}
                          onContextMenu={(event) => onShowContextMenu(event, date, { event: item.event })}
                        >
                          {item.event.title}
                        </button>
                      );
                    }

                    const tagId = item.kind === 'blood-pressure' ? 'blood-pressure' : 'blood-sugar';
                    return (
                      <span
                        className={`calendar-date-reading calendar-date-reading--${item.kind}`}
                        key={`${item.kind}-${item.id}`}
                        style={readingTagStyle(tagId, tags)}
                        title={calendarItemDescription(item)}
                        aria-label={calendarItemDescription(item)}
                      >
                        {calendarItemLabel(item)}
                      </span>
                    );
                  })}
                  {calendarItems.length > 2 && (
                    <button className="calendar-date-event-more" type="button">
                      +{calendarItems.length - 2} more
                    </button>
                  )}
                </span>
              )}
              {isToday && <span className="calendar-date-today">Today</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CalendarMonthView;
