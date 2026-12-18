import type { FormEvent } from 'react';
import { FiSave, FiX } from 'react-icons/fi';
import Ringtone from '../../../shared/components/Ringtone/Ringtone';
import { ALARM_WEEKDAYS } from '../alarms';

export type AlarmDraft = {
  title: string;
  time: string;
  weekdays: number[];
  ringtone: string;
};

type AlarmFormProps = {
  draft: AlarmDraft;
  editing: boolean;
  onDraftChange: (draft: AlarmDraft) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

const AlarmForm = ({ draft, editing, onDraftChange, onClose, onSubmit }: AlarmFormProps) => {
  const toggleWeekday = (weekday: number) => {
    onDraftChange({
      ...draft,
      weekdays: draft.weekdays.includes(weekday)
        ? draft.weekdays.filter((day) => day !== weekday)
        : [...draft.weekdays, weekday],
    });
  };

  return (
    <form className="inset-panel alarm-form" onSubmit={onSubmit}>
      <div className="alarm-form-heading">
        <div>
          <h2>{editing ? 'Edit alarm' : 'Create an alarm'}</h2>
          <p>Choose when this alarm repeats.</p>
        </div>
        <button
          className="icon-button icon-button--square"
          type="button"
          aria-label="Close alarm form"
          onClick={onClose}
        >
          <FiX aria-hidden="true" />
        </button>
      </div>

      <div className="alarm-form-fields">
        <label className="alarm-field">
          <span>Title</span>
          <input
            className="field-control"
            type="text"
            maxLength={60}
            required
            value={draft.title}
            onChange={(event) => onDraftChange({ ...draft, title: event.currentTarget.value })}
            placeholder="e.g. Wake up"
          />
        </label>

        <label className="alarm-field">
          <span>Time</span>
          <input
            className="field-control alarm-time-input"
            type="time"
            required
            value={draft.time}
            onChange={(event) => onDraftChange({ ...draft, time: event.currentTarget.value })}
          />
        </label>

        <fieldset className="alarm-weekdays-field">
          <legend>Repeat on</legend>
          <div className="alarm-weekdays" role="group" aria-label="Repeat on weekdays">
            {ALARM_WEEKDAYS.map((weekday) => {
              const selected = draft.weekdays.includes(weekday.value);
              return (
                <button
                  key={weekday.value}
                  className={`alarm-weekday${selected ? ' alarm-weekday--selected' : ''}`}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleWeekday(weekday.value)}
                >
                  {weekday.shortLabel}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="alarm-ringtone-field">
          <span>Ringtone</span>
          <Ringtone
            audioState="stop"
            value={draft.ringtone}
            onChange={(ringtone) => onDraftChange({ ...draft, ringtone })}
          />
        </div>

        <div className="alarm-form-actions">
          <button className="button" type="button" onClick={onClose}>Cancel</button>
          <button className="button button--primary" type="submit">
            <FiSave aria-hidden="true" />
            {editing ? 'Save changes' : 'Create alarm'}
          </button>
        </div>
      </div>
    </form>
  );
};

export default AlarmForm;
