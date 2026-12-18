import type { MouseEvent } from 'react';
import { FiPlus } from 'react-icons/fi';
import type { CalendarTag } from '../calendarEvents';
import type { CalendarStyle } from '../calendarTypes';

type CalendarTagSectionProps = {
  tags: CalendarTag[];
  tagStorageError: string;
  bloodPressureError: string;
  bloodSugarError: string;
  onAddTag: () => void;
  onToggleVisibility: (tagId: string) => void;
  onTagContextMenu: (event: MouseEvent, tag: CalendarTag) => void;
};

const CalendarTagSection = ({
  tags,
  tagStorageError,
  bloodPressureError,
  bloodSugarError,
  onAddTag,
  onToggleVisibility,
  onTagContextMenu,
}: CalendarTagSectionProps) => (
  <section className="calendar-tag-section" aria-label="Calendar tags">
    <div className="calendar-tag-section-heading">
      <div>
        <h2>Tags</h2>
        <p>Click a tag to show or hide its events. Right-click to edit its label or color.</p>
      </div>
      <button
        className="button calendar-tag-add"
        type="button"
        onClick={onAddTag}
        disabled={Boolean(tagStorageError)}
      >
        <FiPlus aria-hidden="true" />
        Add custom tag
      </button>
    </div>
    <div className="calendar-tag-filters" role="group" aria-label="Show events by tag">
      {tags.map((tag) => (
        <button
          className={`calendar-tag-filter${tag.enabled ? ' is-enabled' : ' is-disabled'}`}
          type="button"
          key={tag.id}
          aria-pressed={tag.enabled}
          disabled={Boolean(tagStorageError)}
          title={`${tag.enabled ? 'Hide' : 'Show'} ${tag.label} events; right-click to edit`}
          style={{ '--calendar-tag-color': tag.color } as CalendarStyle}
          onClick={() => onToggleVisibility(tag.id)}
          onContextMenu={(event) => onTagContextMenu(event, tag)}
        >
          <span className="calendar-tag-dot" aria-hidden="true" />
          <span>{tag.label}</span>
        </button>
      ))}
    </div>
    {tagStorageError && <p className="calendar-error" role="alert">{tagStorageError}</p>}
    {bloodPressureError && <p className="calendar-error" role="alert">Blood pressure readings could not be loaded: {bloodPressureError}</p>}
    {bloodSugarError && <p className="calendar-error" role="alert">{bloodSugarError}</p>}
  </section>
);

export default CalendarTagSection;
