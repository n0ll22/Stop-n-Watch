import { Fragment, useEffect, useRef, type MouseEvent } from 'react';
import { FiMinus, FiPlus } from 'react-icons/fi';
import type { BloodPressureReading } from '../../blood-pressure/bloodPressureReadings';
import { eventOccursOnDate, type CalendarEvent, type CalendarTag } from '../calendarEvents';
import type { BloodSugarReading } from '../calendarReadings';
import type { CalendarReadingItem, ContextMenuState, ScheduleMode } from '../calendarTypes';
import {
  DEFAULT_SLOT_HEIGHT_REM,
  MAX_ZOOM_PERCENT,
  MIN_ZOOM_PERCENT,
  timeSlots,
  calendarItemDescription,
  calendarItemLabel,
  eventTagStyle,
  formatDate,
  getCalendarItemsForDate,
  getTimedEventPosition,
  isTimedReadingItem,
  readingTagStyle,
  sameDate,
  startOfWeek,
  toDateInputValue,
  enabledEventTags,
} from '../calendarUtils';

type CalendarScheduleProps = {
  view: 'day' | 'week';
  scheduleMode: ScheduleMode;
  scheduleHeight: number;
  zoomPercent: number;
  selectedDate: Date;
  today: Date;
  visibleEvents: CalendarEvent[];
  tags: CalendarTag[];
  bloodPressureReadings: BloodPressureReading[];
  bloodSugarReadings: BloodSugarReading[];
  onSelectDate: (date: Date) => void;
  onScheduleModeChange: (mode: ScheduleMode) => void;
  onResize: (amount: number) => void;
  onZoomChange: (direction: -1 | 1) => void;
  onShowContextMenu: (
    event: MouseEvent,
    date: Date,
    details?: Partial<ContextMenuState>,
  ) => void;
  onEditEvent: (event: CalendarEvent) => void;
};

const CalendarSchedule = ({
  view,
  scheduleMode,
  scheduleHeight,
  zoomPercent,
  selectedDate,
  today,
  visibleEvents,
  tags,
  bloodPressureReadings,
  bloodSugarReadings,
  onSelectDate,
  onScheduleModeChange,
  onResize,
  onZoomChange,
  onShowContextMenu,
  onEditEvent,
}: CalendarScheduleProps) => {
  const scheduleRef = useRef<HTMLElement | null>(null);
  const scheduleDates = view === 'week'
    ? Array.from({ length: 7 }, (_, index) => {
        const date = startOfWeek(selectedDate);
        date.setDate(date.getDate() + index);
        return date;
      })
    : [selectedDate];
  const slotHeight = DEFAULT_SLOT_HEIGHT_REM * zoomPercent / 100;
  const getItemsForDate = (dateValue: string) =>
    getCalendarItemsForDate(dateValue, visibleEvents, tags, bloodPressureReadings, bloodSugarReadings);

  useEffect(() => {
    const schedule = scheduleRef.current;
    if (scheduleMode !== 'resize' || !schedule) return;

    const resizeSchedule = (event: WheelEvent) => {
      if (event.deltaY === 0) return;

      event.preventDefault();
      onResize(event.deltaY * 0.6);
    };

    schedule.addEventListener('wheel', resizeSchedule, { passive: false });
    return () => schedule.removeEventListener('wheel', resizeSchedule);
  }, [onResize, scheduleMode, view]);

  return (
    <>
      <div className="calendar-schedule-options">
        <span>Timeline</span>
        <div className="calendar-schedule-mode" role="group" aria-label="Timeline scrolling mode">
          <button
            className={`calendar-schedule-mode-button${scheduleMode === 'scroll' ? ' is-active' : ''}`}
            type="button"
            aria-pressed={scheduleMode === 'scroll'}
            onClick={() => onScheduleModeChange('scroll')}
          >
            Scroll inside
          </button>
          {import.meta.env.DEV && (
            <button
              className={`calendar-schedule-mode-button${scheduleMode === 'resize' ? ' is-active' : ''}`}
              type="button"
              aria-pressed={scheduleMode === 'resize'}
              onClick={() => onScheduleModeChange('resize')}
            >
              Resize on scroll
            </button>
          )}
        </div>
        <span className="calendar-schedule-help">
          {scheduleMode === 'scroll' ? 'Scroll within the timeline.' : 'Hover over the timeline and scroll to resize it.'}
        </span>
        <div className="calendar-zoom-controls" role="group" aria-label="Timeline zoom">
          <span>Spacing</span>
          <button
            className="icon-button calendar-zoom-button"
            type="button"
            aria-label="Decrease timeline spacing"
            title="Decrease timeline spacing"
            disabled={zoomPercent === MIN_ZOOM_PERCENT}
            onClick={() => onZoomChange(-1)}
          >
            <FiMinus aria-hidden="true" />
          </button>
          <output className="calendar-zoom-value" aria-live="polite">{zoomPercent}%</output>
          <button
            className="icon-button calendar-zoom-button"
            type="button"
            aria-label="Increase timeline spacing"
            title="Increase timeline spacing"
            disabled={zoomPercent === MAX_ZOOM_PERCENT}
            onClick={() => onZoomChange(1)}
          >
            <FiPlus aria-hidden="true" />
          </button>
        </div>
      </div>

      <section
        className={`calendar-schedule calendar-schedule--${view} calendar-schedule--${scheduleMode}`}
        aria-label={`${view} time grid`}
        ref={scheduleRef}
        style={scheduleMode === 'resize' ? { height: `${scheduleHeight}px` } : undefined}
      >
        <div className="calendar-schedule-header">
          <span className="calendar-time-gutter" aria-hidden="true" />
          {scheduleDates.map((date) => {
            const dateValue = toDateInputValue(date);
            const itemCount = getItemsForDate(dateValue).length;
            return (
              <button
                className={`calendar-schedule-date${sameDate(date, selectedDate) ? ' is-selected' : ''}${sameDate(date, today) ? ' is-today' : ''}`}
                type="button"
                key={`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`}
                aria-pressed={sameDate(date, selectedDate)}
                onClick={() => onSelectDate(date)}
                onContextMenu={(event) => onShowContextMenu(event, date)}
              >
                <span>{formatDate(date, { weekday: 'short' })}</span>
                <strong>{date.getDate()}</strong>
                {itemCount > 0 && <small>{itemCount} item{itemCount === 1 ? '' : 's'}</small>}
              </button>
            );
          })}
          <span className="calendar-time-gutter calendar-all-day-label">All day</span>
          {scheduleDates.map((date) => {
            const dateValue = toDateInputValue(date);
            const untimedReadings = getItemsForDate(dateValue).filter(
              (item): item is CalendarReadingItem =>
                item.kind !== 'event' && !isTimedReadingItem(item),
            );
            const allDayEvents = visibleEvents.filter((event) =>
              event.isAllDay && eventOccursOnDate(event, dateValue),
            );
            return (
              <div
                className="calendar-all-day-cell"
                key={`all-day-${dateValue}`}
                onContextMenu={(event) => onShowContextMenu(event, date)}
              >
                {allDayEvents.map((event) => (
                  <button
                    className="calendar-all-day-event"
                    type="button"
                    key={event.id}
                    style={eventTagStyle(event, tags)}
                    onClick={() => onEditEvent(event)}
                    onContextMenu={(mouseEvent) => onShowContextMenu(mouseEvent, date, { event })}
                  >
                    {event.title}
                  </button>
                ))}
                {untimedReadings.map((item) => (
                  <span
                    className="calendar-all-day-reading"
                    key={`${item.kind}-${item.id}`}
                    style={readingTagStyle(item.kind === 'blood-pressure' ? 'blood-pressure' : 'blood-sugar', tags)}
                    title={calendarItemDescription(item)}
                  >
                    {calendarItemLabel(item)}
                  </span>
                ))}
              </div>
            );
          })}
        </div>
        <div className="calendar-schedule-grid" style={{ gridAutoRows: `${slotHeight}rem` }}>
          {timeSlots.map(({ hour, minute, line }) => {
            const showTimeLabel = minute === 0 || (zoomPercent >= 100 && minute === 30) || (zoomPercent >= 200 && minute !== 0);

            return (
              <Fragment key={`${hour}-${minute}`}>
                <span
                  className={`calendar-time-label calendar-time-label--${line}${showTimeLabel ? '' : ' is-hidden'}`}
                  aria-hidden={!showTimeLabel}
                >
                  {`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`}
                </span>
                {scheduleDates.map((date) => (
                  <span
                    className={`calendar-time-slot calendar-time-slot--${line}`}
                    key={`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${hour}-${minute}`}
                    aria-label={`Add event on ${formatDate(date, { dateStyle: 'full' })} at ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} using the context menu`}
                    onContextMenu={(event) => onShowContextMenu(event, date, { time: { hour, minute } })}
                  />
                ))}
              </Fragment>
            );
          })}
          <div
            className="calendar-timeline-event-layer"
            style={{
              left: '4.25rem',
              gridTemplateColumns: `repeat(${scheduleDates.length}, minmax(0, 1fr))`,
            }}
          >
            {scheduleDates.map((date) => {
              const dateValue = toDateInputValue(date);
              const positionedEvents = visibleEvents
                .filter((event) => !event.isAllDay && eventOccursOnDate(event, dateValue))
                .map((event) => ({
                  event,
                  position: getTimedEventPosition(event, dateValue, slotHeight),
                }))
                .filter((item): item is { event: CalendarEvent; position: NonNullable<ReturnType<typeof getTimedEventPosition>> } =>
                  item.position !== null,
                )
                .sort((first, second) => first.position.top - second.position.top);
              const timelineReadings = getItemsForDate(dateValue).filter(isTimedReadingItem);
              const laneEnds: number[] = [];
              const laneAssignments = positionedEvents.map((item) => {
                const lane = laneEnds.findIndex((end) => end <= item.position.startMinutes);
                const laneIndex = lane < 0 ? laneEnds.length : lane;
                laneEnds[laneIndex] = item.position.endMinutes;
                return { ...item, lane: laneIndex };
              });
              const laneCount = Math.max(laneEnds.length, 1);

              return (
                <div className="calendar-timeline-day" key={`timeline-${dateValue}`}>
                  {laneAssignments.map(({ event, position, lane }) => (
                    <button
                      className="calendar-timeline-event"
                      type="button"
                      key={event.id}
                      style={{
                        ...eventTagStyle(event, tags),
                        top: `${position.top}rem`,
                        height: `${position.height}rem`,
                        left: `calc(${lane * 100 / laneCount}% + 2px)`,
                        width: `calc(${100 / laneCount}% - 4px)`,
                      }}
                      onClick={() => onEditEvent(event)}
                      onContextMenu={(mouseEvent) => onShowContextMenu(mouseEvent, date, { event })}
                    >
                      <span>{position.startLabel}–{position.endLabel}</span>
                      <strong>{event.title}</strong>
                      {enabledEventTags(event, tags).length > 0 && (
                        <small>{enabledEventTags(event, tags).map((tag) => tag.label).join(', ')}</small>
                      )}
                    </button>
                  ))}
                  {timelineReadings.map((item) => {
                    const sameTimeItems = timelineReadings.filter(
                      (reading) => reading.sortTime === item.sortTime,
                    );
                    const lane = sameTimeItems.findIndex(
                      (reading) => reading.kind === item.kind && reading.id === item.id,
                    );
                    const [hour, minute] = item.sortTime.split(':').map(Number);
                    const tagId = item.kind === 'blood-pressure' ? 'blood-pressure' : 'blood-sugar';

                    return (
                      <span
                        className={`calendar-timeline-reading calendar-timeline-reading--${item.kind}`}
                        key={`${item.kind}-${item.id}`}
                        style={{
                          ...readingTagStyle(tagId, tags),
                          top: `${((hour * 60 + minute) / 15) * slotHeight}rem`,
                          left: `calc(${lane * 100 / sameTimeItems.length}% + 2px)`,
                          width: `calc(${100 / sameTimeItems.length}% - 4px)`,
                        }}
                        title={calendarItemDescription(item)}
                        aria-label={calendarItemDescription(item)}
                      >
                        <strong>{item.sortTime}</strong> {calendarItemLabel(item)}
                      </span>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
};

export default CalendarSchedule;
