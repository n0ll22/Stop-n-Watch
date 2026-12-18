import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { FiX } from 'react-icons/fi';
import CalendarColorWheel from './CalendarColorWheel';
import type { TagDraft } from '../calendarTypes';

type CalendarTagFormProps = {
  draft: TagDraft;
  editing: boolean;
  error: string;
  onDraftChange: Dispatch<SetStateAction<TagDraft>>;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

const CalendarTagForm = ({
  draft,
  editing,
  error,
  onDraftChange,
  onClose,
  onSubmit,
}: CalendarTagFormProps) => (
  <div className="calendar-form-overlay">
    <section
      className="surface-card calendar-tag-form"
      role="dialog"
      aria-modal="true"
      aria-labelledby="calendar-tag-form-title"
    >
      <header className="calendar-event-form-header">
        <div>
          <p className="eyebrow">Calendar tags</p>
          <h2 id="calendar-tag-form-title">{editing ? 'Edit tag' : 'Add custom tag'}</h2>
        </div>
        <button className="icon-button" type="button" aria-label="Close tag form" onClick={onClose}>
          <FiX aria-hidden="true" />
        </button>
      </header>
      <form onSubmit={onSubmit}>
        <label className="calendar-form-field">
          <span>Tag label</span>
          <input
            className="field-control"
            autoFocus
            maxLength={40}
            required
            value={draft.label}
            onChange={(event) => {
              const label = event.currentTarget.value;
              onDraftChange((current) => ({ ...current, label }));
            }}
          />
        </label>
        <CalendarColorWheel
          value={draft.color}
          onChange={(color) => onDraftChange((current) => ({ ...current, color }))}
        />
        {error && <p className="calendar-error" role="alert">{error}</p>}
        <div className="calendar-form-actions">
          <button className="button" type="button" onClick={onClose}>Cancel</button>
          <button className="button button--primary" type="submit">
            {editing ? 'Save tag' : 'Create tag'}
          </button>
        </div>
      </form>
    </section>
  </div>
);

export default CalendarTagForm;
