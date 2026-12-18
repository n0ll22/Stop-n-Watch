import type { CSSProperties, Dispatch, FormEvent, SetStateAction } from 'react';
import { FiPlus, FiX } from 'react-icons/fi';
import Ringtone from '../../../shared/components/Ringtone/Ringtone';
import type { CalendarTag } from '../calendarEvents';
import type { EventDraft } from '../calendarTypes';
import { toDateTimeInputValue } from '../calendarUtils';

type CalendarEventFormProps = {
  draft: EventDraft;
  editing: boolean;
  tags: CalendarTag[];
  error: string;
  fromMin?: string;
  onDraftChange: Dispatch<SetStateAction<EventDraft>>;
  onUpdateEventStart: (from: string) => void;
  onAddReminder: () => void;
  onClose: () => void;
  onDelete: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

const CalendarEventForm = ({
  draft,
  editing,
  tags,
  error,
  fromMin,
  onDraftChange,
  onUpdateEventStart,
  onAddReminder,
  onClose,
  onDelete,
  onSubmit,
}: CalendarEventFormProps) => {
  const handleAllDayChange = (isAllDay: boolean) => {
    onDraftChange((current) => {
      const date = current.from.slice(0, 10);
      if (isAllDay) {
        const oldStart = new Date(current.from).getTime();
        const newStart = new Date(`${date}T09:00`).getTime();
        const shift = Number.isFinite(oldStart) ? newStart - oldStart : 0;
        return {
          ...current,
          isAllDay,
          from: date,
          to: date,
          reminders: current.reminders.map((reminder) => {
            const reminderTime = new Date(reminder).getTime();
            return shift && Number.isFinite(reminderTime)
              ? toDateTimeInputValue(new Date(reminderTime + shift))
              : reminder;
          }),
        };
      }

      const now = new Date();
      const start = new Date(`${date}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`);
      const end = new Date(start.getTime() + 60 * 60 * 1000);
      const oldStart = new Date(`${date}T09:00`).getTime();
      const shift = Number.isFinite(oldStart) ? start.getTime() - oldStart : 0;
      return {
        ...current,
        isAllDay,
        from: toDateTimeInputValue(start),
        to: toDateTimeInputValue(end),
        reminders: current.reminders.map((reminder) => {
          const reminderTime = new Date(reminder).getTime();
          return shift && Number.isFinite(reminderTime)
            ? toDateTimeInputValue(new Date(reminderTime + shift))
            : reminder;
        }),
      };
    });
  };

  return (
    <div className="calendar-form-overlay">
      <section
        className="surface-card calendar-event-form"
        role="dialog"
        aria-modal="true"
        aria-labelledby="calendar-event-form-title"
      >
        <header className="calendar-event-form-header">
          <div>
            <p className="eyebrow">Calendar</p>
            <h2 id="calendar-event-form-title">{editing ? 'Edit event' : 'Add event'}</h2>
          </div>
          <button className="icon-button" type="button" aria-label="Close event form" onClick={onClose}>
            <FiX aria-hidden="true" />
          </button>
        </header>
        <form onSubmit={onSubmit}>
          <label className="calendar-form-field">
            <span>Title</span>
            <input
              className="field-control"
              autoFocus
              maxLength={120}
              required
              value={draft.title}
              onChange={(event) => {
                const title = event.currentTarget.value;
                onDraftChange((current) => ({ ...current, title }));
              }}
            />
          </label>
          <label className="calendar-form-field">
            <span>Description</span>
            <textarea
              className="field-control calendar-description-input"
              rows={3}
              value={draft.description}
              onChange={(event) => {
                const description = event.currentTarget.value;
                onDraftChange((current) => ({ ...current, description }));
              }}
            />
          </label>
          <label className="calendar-checkbox-field">
            <input
              type="checkbox"
              checked={draft.isAllDay}
              onChange={(event) => handleAllDayChange(event.currentTarget.checked)}
            />
            <span>All day</span>
          </label>
          <div className="calendar-form-dates">
            <label className="calendar-form-field">
              <span>From</span>
              <input
                className="field-control"
                type={draft.isAllDay ? 'date' : 'datetime-local'}
                min={fromMin}
                required
                value={draft.from}
                onChange={(event) => onUpdateEventStart(event.currentTarget.value)}
              />
            </label>
            <label className="calendar-form-field">
              <span>To</span>
              <input
                className="field-control"
                type={draft.isAllDay ? 'date' : 'datetime-local'}
                required
                value={draft.to}
                onChange={(event) => {
                  const to = event.currentTarget.value;
                  onDraftChange((current) => ({ ...current, to }));
                }}
              />
            </label>
          </div>
          <fieldset className="calendar-form-tags">
            <legend>Tags</legend>
            <div className="calendar-form-tag-options">
              {tags.map((tag) => (
                <label
                  className={`calendar-form-tag${tag.enabled ? '' : ' is-hidden'}`}
                  key={tag.id}
                  style={{ '--calendar-tag-color': tag.color } as CSSProperties}
                >
                  <input
                    type="checkbox"
                    checked={draft.tags.includes(tag.id)}
                    onChange={(event) => {
                      const checked = event.currentTarget.checked;
                      onDraftChange((current) => ({
                        ...current,
                        tags: checked
                          ? [...current.tags, tag.id]
                          : current.tags.filter((tagId) => tagId !== tag.id),
                      }));
                    }}
                  />
                  <span className="calendar-tag-dot" aria-hidden="true" />
                  <span>{tag.label}</span>
                  {!tag.enabled && <small>Hidden on calendar</small>}
                </label>
              ))}
              {tags.length === 0 && <span className="calendar-form-no-tags">Create a tag to categorize this event.</span>}
            </div>
          </fieldset>
          <label className="calendar-checkbox-field">
            <input
              type="checkbox"
              checked={draft.isAlarmed}
              onChange={(event) => {
                const isAlarmed = event.currentTarget.checked;
                onDraftChange((current) => ({ ...current, isAlarmed }));
              }}
            />
            <span>Alarm at {draft.isAllDay ? '09:00 on the start date' : 'event start'}</span>
          </label>
          <div className="calendar-form-sound">
            <span>Alarm ringtone</span>
            <Ringtone
              audioState="stop"
              value={draft.alarm}
              onChange={(alarm) => onDraftChange((current) => ({ ...current, alarm }))}
            />
          </div>
          <div className="calendar-reminders">
            <div className="calendar-reminders-header">
              <span>Reminders</span>
              <button className="button calendar-reminder-add" type="button" onClick={onAddReminder}>
                <FiPlus aria-hidden="true" />
                Add reminder
              </button>
            </div>
            {draft.reminders.map((reminder, index) => (
              <div className="calendar-reminder-row" key={`reminder-${index}`}>
                <input
                  className="field-control"
                  aria-label={`Reminder ${index + 1}`}
                  type="datetime-local"
                  required
                  value={reminder}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    onDraftChange((current) => ({
                      ...current,
                      reminders: current.reminders.map((reminderValue, reminderIndex) =>
                        reminderIndex === index ? value : reminderValue,
                      ),
                    }));
                  }}
                />
                <button
                  className="icon-button"
                  type="button"
                  aria-label={`Remove reminder ${index + 1}`}
                  onClick={() => onDraftChange((current) => ({
                    ...current,
                    reminders: current.reminders.filter((_, reminderIndex) => reminderIndex !== index),
                  }))}
                >
                  <FiX aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
          {error && <p className="calendar-error" role="alert">{error}</p>}
          <div className="calendar-form-actions">
            {editing && (
              <button className="button calendar-delete-event-button" type="button" onClick={onDelete}>
                Delete event
              </button>
            )}
            <button className="button" type="button" onClick={onClose}>Cancel</button>
            <button className="button button--primary" type="submit">{editing ? 'Save changes' : 'Save event'}</button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default CalendarEventForm;
