import { useCallback, useEffect, useState, type FormEvent, type MouseEvent } from 'react';
import { refreshStoredData } from '../../shared/data/dataStore';
import AlertPopup from '../../shared/components/AlertPopup/AlertPopup';
import {
  readBloodPressureReadings,
  type BloodPressureReading,
} from '../blood-pressure/bloodPressureReadings';
import {
  getDefaultCalendarTags,
  readCalendarEvents,
  readCalendarTags,
  saveCalendarEvents,
  saveCalendarTags,
  type CalendarTag,
  type CalendarEvent,
} from './calendarEvents';
import { fetchBloodSugarReadings, type BloodSugarReading } from './calendarReadings';
import type { CalendarView, ContextMenuState, EventDraft, ScheduleMode, TagDraft } from './calendarTypes';
import {
  DEFAULT_SCHEDULE_HEIGHT,
  MAX_SCHEDULE_HEIGHT,
  MAX_ZOOM_PERCENT,
  MIN_SCHEDULE_HEIGHT,
  MIN_ZOOM_PERCENT,
  ZOOM_STEP_PERCENT,
  createEventDraft,
  dateInMonth,
  errorMessage,
  formatDate,
  getCalendarItemsForDate,
  getDateTimeFromStart,
  isEventStartInPast,
  startOfWeek,
  toDateInputValue,
  toDateTimeInputValue,
} from './calendarUtils';
import CalendarAgenda from './components/CalendarAgenda';
import CalendarContextMenu from './components/CalendarContextMenu';
import CalendarEventForm from './components/CalendarEventForm';
import CalendarMonthView from './components/CalendarMonthView';
import CalendarPageHeader from './components/CalendarPageHeader';
import CalendarSchedule from './components/CalendarSchedule';
import CalendarTagForm from './components/CalendarTagForm';
import CalendarTagSection from './components/CalendarTagSection';
import CalendarToolbar from './components/CalendarToolbar';
import './CalendarPage.css';

const readInitialCalendarEvents = () => {
  try {
    return { events: readCalendarEvents(), error: '' };
  } catch (error) {
    return {
      events: [] as CalendarEvent[],
      error: error instanceof Error ? error.message : 'Saved calendar events could not be read.',
    };
  }
};

const readInitialCalendarTags = () => {
  try {
    return { tags: readCalendarTags(), error: '' };
  } catch (error) {
    return {
      tags: getDefaultCalendarTags(),
      error: error instanceof Error ? error.message : 'Saved calendar tags could not be read.',
    };
  }
};

const readInitialBloodPressureReadings = () => {
  try {
    return { readings: readBloodPressureReadings(), error: '' };
  } catch (error) {
    return {
      readings: [] as BloodPressureReading[],
      error: error instanceof Error ? error.message : 'Blood pressure readings could not be read.',
    };
  }
};

const CalendarPage = () => {
  const [initialCalendarData] = useState(readInitialCalendarEvents);
  const [initialTagData] = useState(readInitialCalendarTags);
  const [initialBloodPressureData] = useState(readInitialBloodPressureReadings);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [today, setToday] = useState(() => new Date());
  const [events, setEvents] = useState<CalendarEvent[]>(initialCalendarData.events);
  const [storageError, setStorageError] = useState(initialCalendarData.error);
  const [tags, setTags] = useState<CalendarTag[]>(initialTagData.tags);
  const [tagStorageError, setTagStorageError] = useState(initialTagData.error);
  const [bloodPressureReadings, setBloodPressureReadings] = useState<BloodPressureReading[]>(initialBloodPressureData.readings);
  const [bloodPressureError, setBloodPressureError] = useState(initialBloodPressureData.error);
  const [bloodSugarReadings, setBloodSugarReadings] = useState<BloodSugarReading[]>([]);
  const [bloodSugarError, setBloodSugarError] = useState('');
  const [eventFormOpen, setEventFormOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CalendarEvent | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [tagFormOpen, setTagFormOpen] = useState(false);
  const [editingTagId, setEditingTagId] = useState<string | null>(null);
  const [tagDraft, setTagDraft] = useState<TagDraft>({ label: '', color: '#4385df' });
  const [tagFormError, setTagFormError] = useState('');
  const [draft, setDraft] = useState<EventDraft>(() => createEventDraft(new Date()));
  const [formNow, setFormNow] = useState(() => new Date());
  const [view, setView] = useState<CalendarView>('month');
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>('scroll');
  const [scheduleHeight, setScheduleHeight] = useState(DEFAULT_SCHEDULE_HEIGHT);
  const [zoomPercent, setZoomPercent] = useState(100);
  const year = selectedDate.getFullYear();
  const selectedDateValue = toDateInputValue(selectedDate);
  const existingEvent = events.find((calendarEvent) => calendarEvent.id === editingEventId);
  const visibleEvents = events.filter((calendarEvent) =>
    calendarEvent.tags.length === 0 ||
    calendarEvent.tags.some((tagId) => tags.some((tag) => tag.id === tagId && tag.enabled)),
  );
  const now = formNow;
  const minDate = toDateInputValue(now);
  const minDateTime = toDateTimeInputValue(new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    now.getHours(),
    now.getMinutes(),
  ));
  const unchangedPastStart = Boolean(
    existingEvent &&
    isEventStartInPast(existingEvent.from, existingEvent.isAllDay, now) &&
    draft.from === existingEvent.from &&
    draft.isAllDay === existingEvent.isAllDay,
  );
  const fromMin = unchangedPastStart
    ? existingEvent?.from
    : draft.isAllDay ? minDate : minDateTime;
  const selectedDayItems = getCalendarItemsForDate(
    selectedDateValue,
    visibleEvents,
    tags,
    bloodPressureReadings,
    bloodSugarReadings,
  );
  const resizeSchedule = useCallback((amount: number) => {
    setScheduleHeight((height) => Math.min(
      MAX_SCHEDULE_HEIGHT,
      Math.max(MIN_SCHEDULE_HEIGHT, height + amount),
    ));
  }, []);
  const changeScheduleZoom = useCallback((direction: -1 | 1) => {
    setZoomPercent((percent) => Math.min(
      MAX_ZOOM_PERCENT,
      Math.max(MIN_ZOOM_PERCENT, percent + direction * ZOOM_STEP_PERCENT),
    ));
  }, []);

  const openNewEventForm = (date = selectedDate, time?: ContextMenuState['time']) => {
    setSelectedDate(new Date(date.getFullYear(), date.getMonth(), date.getDate()));
    setFormNow(new Date());
    setContextMenu(null);
    setEditingEventId(null);
    setDraft(createEventDraft(date, time));
    setFormError('');
    setEventFormOpen(true);
  };

  const openEditEventForm = (calendarEvent: CalendarEvent) => {
    setFormNow(new Date());
    setContextMenu(null);
    setEditingEventId(calendarEvent.id);
    setDraft({
      title: calendarEvent.title,
      description: calendarEvent.description,
      isAllDay: calendarEvent.isAllDay,
      from: calendarEvent.from,
      to: calendarEvent.to,
      isAlarmed: calendarEvent.isAlarmed,
      alarm: calendarEvent.alarm,
      reminders: [...calendarEvent.reminders],
      tags: [...calendarEvent.tags],
    });
    setFormError('');
    setEventFormOpen(true);
  };

  const openTagForm = (tag?: CalendarTag) => {
    if (tagStorageError) return;
    setContextMenu(null);
    setEditingTagId(tag?.id ?? null);
    setTagDraft(tag ? { label: tag.label, color: tag.color } : { label: '', color: '#4385df' });
    setTagFormError('');
    setTagFormOpen(true);
  };

  const saveTag = async (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    const label = tagDraft.label.trim();
    if (!label) {
      setTagFormError('Enter a tag label.');
      return;
    }
    if (tags.some((tag) => tag.id !== editingTagId && tag.label.toLocaleLowerCase() === label.toLocaleLowerCase())) {
      setTagFormError('A tag with this label already exists.');
      return;
    }
    if (!/^#[\da-f]{6}$/i.test(tagDraft.color)) {
      setTagFormError('Choose a valid tag color.');
      return;
    }

    const existingTag = tags.find((tag) => tag.id === editingTagId);
    const savedTag: CalendarTag = {
      id: existingTag?.id ?? crypto.randomUUID(),
      label,
      color: tagDraft.color,
      enabled: existingTag?.enabled ?? true,
      isBuiltIn: existingTag?.isBuiltIn ?? false,
    };
    const nextTags = existingTag
      ? tags.map((tag) => tag.id === savedTag.id ? savedTag : tag)
      : [...tags, savedTag];

    try {
      await saveCalendarTags(nextTags);
      setTags(nextTags);
      setTagFormOpen(false);
      setEditingTagId(null);
      setTagFormError('');
      setTagStorageError('');
    } catch (error) {
      setTagFormError(error instanceof Error ? error.message : 'The tag could not be saved.');
    }
  };

  const toggleTagVisibility = async (tagId: string) => {
    if (tagStorageError) return;
    const nextTags = tags.map((tag) =>
      tag.id === tagId ? { ...tag, enabled: !tag.enabled } : tag,
    );
    try {
      await saveCalendarTags(nextTags);
      setTags(nextTags);
      setTagStorageError('');
    } catch (error) {
      setTagStorageError(error instanceof Error ? error.message : 'The tag visibility could not be saved.');
    }
  };

  const showContextMenu = (mouseEvent: MouseEvent, date: Date, details: Partial<ContextMenuState> = {}) => {
    mouseEvent.preventDefault();
    mouseEvent.stopPropagation();
    setContextMenu({
      x: Math.max(8, Math.min(mouseEvent.clientX, window.innerWidth - 200)),
      y: Math.max(8, Math.min(mouseEvent.clientY, window.innerHeight - 120)),
      date,
      ...details,
    });
  };

  const showTagContextMenu = (mouseEvent: MouseEvent, tag: CalendarTag) => {
    mouseEvent.preventDefault();
    mouseEvent.stopPropagation();
    setContextMenu({
      x: Math.max(8, Math.min(mouseEvent.clientX, window.innerWidth - 200)),
      y: Math.max(8, Math.min(mouseEvent.clientY, window.innerHeight - 80)),
      date: selectedDate,
      tag,
    });
  };

  useEffect(() => {
    let active = true;
    const loadReadings = async () => {
      try {
        const readings = await fetchBloodSugarReadings();
        if (active) {
          setBloodSugarReadings(readings);
          setBloodSugarError('');
        }
      } catch (error) {
        if (active) {
          setBloodSugarError(
            `Blood sugar readings could not be loaded: ${errorMessage(error)} Start the local data API with “npm run dev:api”.`,
          );
        }
      }
    };
    const refreshOnFocus = () => void loadReadings();

    void loadReadings();
    window.addEventListener('focus', refreshOnFocus);
    return () => {
      active = false;
      window.removeEventListener('focus', refreshOnFocus);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const refreshReadings = async () => {
      try {
        await refreshStoredData<BloodPressureReading[]>('blood-pressure-readings', []);
        if (!active) return;
        setBloodPressureReadings(readBloodPressureReadings());
        setBloodPressureError('');
      } catch (error) {
        if (active) setBloodPressureError(errorMessage(error));
      }
    };
    const refreshOnFocus = () => void refreshReadings();
    const intervalId = window.setInterval(refreshOnFocus, 10_000);
    window.addEventListener('focus', refreshOnFocus);
    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', refreshOnFocus);
    };
  }, []);

  useEffect(() => {
    if (!contextMenu) return;

    const closeMenu = () => setContextMenu(null);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMenu();
    };

    window.addEventListener('click', closeMenu);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('click', closeMenu);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [contextMenu]);

  const saveEvent = async (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    const title = draft.title.trim();
    if (!title) {
      setFormError('Enter an event title.');
      return;
    }
    if (!draft.from || !draft.to || draft.from > draft.to) {
      setFormError('The end date and time must be after the start.');
      return;
    }
    const now = new Date();
    const unchangedPastStart = Boolean(
      existingEvent &&
      draft.from === existingEvent.from &&
      draft.isAllDay === existingEvent.isAllDay,
    );
    if (isEventStartInPast(draft.from, draft.isAllDay, now) && !unchangedPastStart) {
      setFormError('An event cannot start in the past.');
      return;
    }
    if (draft.reminders.some((reminder) => !reminder || Number.isNaN(new Date(reminder).getTime()))) {
      setFormError('Enter a valid date and time for each reminder.');
      return;
    }

    const savedEvent: CalendarEvent = {
      ...draft,
      id: existingEvent?.id ?? crypto.randomUUID(),
      title,
      tags: [...draft.tags],
    };
    const nextEvents = [
      ...events.filter((calendarEvent) => calendarEvent.id !== savedEvent.id),
      savedEvent,
    ].sort((first, second) => first.from.localeCompare(second.from));

    try {
      await saveCalendarEvents(nextEvents);
      setEvents(nextEvents);
      setStorageError('');
      setEventFormOpen(false);
      setEditingEventId(null);
      setFormError('');
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'The event could not be saved.');
    }
  };

  const confirmDeleteEvent = async () => {
    if (!pendingDelete) return;
    const nextEvents = events.filter((calendarEvent) => calendarEvent.id !== pendingDelete.id);
    try {
      await saveCalendarEvents(nextEvents);
      setEvents(nextEvents);
      setStorageError('');
      setPendingDelete(null);
      if (editingEventId === pendingDelete.id) {
        setEventFormOpen(false);
        setEditingEventId(null);
      }
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : 'The event could not be deleted.');
      setPendingDelete(null);
    }
  };

  const addReminder = () => {
    const start = getDateTimeFromStart(draft.from, draft.isAllDay);
    const reminderDate = Number.isNaN(start.getTime()) ? new Date() : new Date(start.getTime() - 30 * 60 * 1000);
    setDraft((current) => ({ ...current, reminders: [...current.reminders, toDateTimeInputValue(reminderDate)] }));
  };

  const updateEventStart = (from: string) => {
    setDraft((current) => {
      const previousStart = getDateTimeFromStart(current.from, current.isAllDay).getTime();
      const nextStart = getDateTimeFromStart(from, current.isAllDay).getTime();
      const shift = Number.isFinite(previousStart) && Number.isFinite(nextStart) ? nextStart - previousStart : 0;
      const reminders = current.reminders.map((reminder) => {
        const reminderTime = new Date(reminder).getTime();
        return shift && Number.isFinite(reminderTime)
          ? toDateTimeInputValue(new Date(reminderTime + shift))
          : reminder;
      });

      if (current.isAllDay) return { ...current, from, to: from, reminders };

      const end = Number.isFinite(nextStart) ? new Date(nextStart + 60 * 60 * 1000) : new Date(Number.NaN);

      return {
        ...current,
        from,
        to: Number.isFinite(end.getTime()) ? toDateTimeInputValue(end) : current.to,
        reminders,
      };
    });
  };

  const requestDeleteEvent = (calendarEvent: CalendarEvent) => {
    setContextMenu(null);
    setPendingDelete(calendarEvent);
  };

  const navigate = (direction: -1 | 1) => {
    const nextDate = new Date(selectedDate);

    switch (view) {
      case 'day':
        nextDate.setDate(nextDate.getDate() + direction);
        break;
      case 'week':
        nextDate.setDate(nextDate.getDate() + direction * 7);
        break;
      case 'month':
        nextDate.setDate(1);
        nextDate.setMonth(nextDate.getMonth() + direction);
        setSelectedDate(dateInMonth(nextDate.getFullYear(), nextDate.getMonth(), selectedDate.getDate()));
        return;
      case 'year':
        setSelectedDate(dateInMonth(nextDate.getFullYear() + direction, nextDate.getMonth(), nextDate.getDate()));
        return;
    }

    setSelectedDate(nextDate);
  };

  const getHeading = () => {
    switch (view) {
      case 'day':
        return formatDate(selectedDate, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      case 'week': {
        const firstDay = startOfWeek(selectedDate);
        const lastDay = new Date(firstDay);
        lastDay.setDate(firstDay.getDate() + 6);
        const sameMonth = firstDay.getMonth() === lastDay.getMonth();

        if (sameMonth) {
          return `${formatDate(firstDay, { month: 'long' })} ${firstDay.getDate()}–${lastDay.getDate()}, ${lastDay.getFullYear()}`;
        }

        return `${formatDate(firstDay, { month: 'short', day: 'numeric' })} – ${formatDate(lastDay, { month: 'short', day: 'numeric', year: 'numeric' })}`;
      }
      case 'month':
        return formatDate(selectedDate, { month: 'long', year: 'numeric' });
      case 'year':
        return String(year);
    }
  };

  const selectDate = (date: Date) => setSelectedDate(new Date(date.getFullYear(), date.getMonth(), date.getDate()));

  return (
    <main className="page-shell">
      <section className="surface-card page-card calendar-card" aria-labelledby="calendar-title">
        <CalendarPageHeader
          addDisabled={Boolean(storageError)}
          onAddEvent={() => openNewEventForm()}
        />
        <CalendarToolbar
          view={view}
          heading={getHeading()}
          onNavigate={navigate}
          onToday={() => {
            const currentDate = new Date();
            setToday(currentDate);
            setSelectedDate(currentDate);
          }}
          onViewChange={setView}
        />
        <CalendarTagSection
          tags={tags}
          tagStorageError={tagStorageError}
          bloodPressureError={bloodPressureError}
          bloodSugarError={bloodSugarError}
          onAddTag={() => openTagForm()}
          onToggleVisibility={toggleTagVisibility}
          onTagContextMenu={showTagContextMenu}
        />

        {view === 'day' || view === 'week' ? (
          <CalendarSchedule
            view={view}
            scheduleMode={scheduleMode}
            scheduleHeight={scheduleHeight}
            zoomPercent={zoomPercent}
            selectedDate={selectedDate}
            today={today}
            visibleEvents={visibleEvents}
            tags={tags}
            bloodPressureReadings={bloodPressureReadings}
            bloodSugarReadings={bloodSugarReadings}
            onSelectDate={selectDate}
            onScheduleModeChange={setScheduleMode}
            onResize={resizeSchedule}
            onZoomChange={changeScheduleZoom}
            onShowContextMenu={showContextMenu}
            onEditEvent={openEditEventForm}
          />
        ) : (
          <CalendarMonthView
            view={view}
            selectedDate={selectedDate}
            today={today}
            visibleEvents={visibleEvents}
            tags={tags}
            bloodPressureReadings={bloodPressureReadings}
            bloodSugarReadings={bloodSugarReadings}
            onSelectDate={selectDate}
            onSelectMonth={(monthIndex) => {
              setSelectedDate(dateInMonth(year, monthIndex, selectedDate.getDate()));
              setView('month');
            }}
            onShowContextMenu={showContextMenu}
            onEditEvent={openEditEventForm}
          />
        )}

        <CalendarAgenda
          selectedDate={selectedDate}
          items={selectedDayItems}
          tags={tags}
          storageError={storageError}
          onAddEvent={() => openNewEventForm()}
          onEditEvent={openEditEventForm}
          onShowContextMenu={showContextMenu}
        />

        {eventFormOpen && (
          <CalendarEventForm
            draft={draft}
            editing={Boolean(editingEventId)}
            tags={tags}
            error={formError}
            fromMin={fromMin}
            onDraftChange={setDraft}
            onUpdateEventStart={updateEventStart}
            onAddReminder={addReminder}
            onClose={() => {
              setEventFormOpen(false);
              setEditingEventId(null);
            }}
            onDelete={() => {
              const event = events.find((calendarEvent) => calendarEvent.id === editingEventId);
              if (event) requestDeleteEvent(event);
            }}
            onSubmit={saveEvent}
          />
        )}

        {tagFormOpen && (
          <CalendarTagForm
            draft={tagDraft}
            editing={Boolean(editingTagId)}
            error={tagFormError}
            onDraftChange={setTagDraft}
            onClose={() => {
              setTagFormOpen(false);
              setEditingTagId(null);
            }}
            onSubmit={saveTag}
          />
        )}

        {contextMenu && (
          <CalendarContextMenu
            contextMenu={contextMenu}
            onEditTag={openTagForm}
            onEditEvent={openEditEventForm}
            onDeleteEvent={requestDeleteEvent}
            onNewEvent={openNewEventForm}
          />
        )}

        {pendingDelete && (
          <AlertPopup
            eyebrow="Calendar"
            title="Delete event?"
            description={`“${pendingDelete.title}” will be permanently deleted.`}
            cancelLabel="Cancel"
            confirmLabel="Delete"
            onDismiss={() => setPendingDelete(null)}
            onConfirm={confirmDeleteEvent}
          />
        )}

        <footer className="calendar-footer">
          <span className="calendar-selected-dot" aria-hidden="true" />
          <span>Selected date</span>
          <strong>{formatDate(selectedDate, { dateStyle: 'medium' })}</strong>
        </footer>
      </section>
    </main>
  );
};

export default CalendarPage;
