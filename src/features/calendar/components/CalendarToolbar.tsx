import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import type { CalendarView } from '../calendarTypes';

const viewOptions: CalendarView[] = ['day', 'week', 'month', 'year'];

type CalendarToolbarProps = {
  view: CalendarView;
  heading: string;
  onNavigate: (direction: -1 | 1) => void;
  onToday: () => void;
  onViewChange: (view: CalendarView) => void;
};

const CalendarToolbar = ({
  view,
  heading,
  onNavigate,
  onToday,
  onViewChange,
}: CalendarToolbarProps) => (
  <div className="calendar-toolbar">
    <div className="calendar-navigation">
      <button
        className="icon-button calendar-nav-button"
        type="button"
        aria-label={`Previous ${view}`}
        onClick={() => onNavigate(-1)}
      >
        <FiChevronLeft aria-hidden="true" />
      </button>
      <h2 className="calendar-heading" aria-live="polite">{heading}</h2>
      <button
        className="icon-button calendar-nav-button"
        type="button"
        aria-label={`Next ${view}`}
        onClick={() => onNavigate(1)}
      >
        <FiChevronRight aria-hidden="true" />
      </button>
      <button className="button calendar-today-button" type="button" onClick={onToday}>
        Today
      </button>
    </div>

    <div className="calendar-view-switcher" role="group" aria-label="Calendar view">
      {viewOptions.map((option) => (
        <button
          key={option}
          type="button"
          className={`calendar-view-button${view === option ? ' is-active' : ''}`}
          aria-pressed={view === option}
          onClick={() => onViewChange(option)}
        >
          {option[0].toUpperCase() + option.slice(1)}
        </button>
      ))}
    </div>
  </div>
);

export default CalendarToolbar;
