import { FiCalendar, FiPlus } from 'react-icons/fi';
import PageHeader from '../../../shared/components/PageHeader/PageHeader';

type CalendarPageHeaderProps = {
  addDisabled: boolean;
  onAddEvent: () => void;
};

const CalendarPageHeader = ({ addDisabled, onAddEvent }: CalendarPageHeaderProps) => (
  <PageHeader
    eyebrow="Plan your days"
    title="Calendar"
    titleId="calendar-title"
    className="calendar-header"
  >
    <span className="icon-tile calendar-header-icon" aria-hidden="true">
      <FiCalendar />
    </span>
    <button
      className="button button--primary calendar-add-button"
      type="button"
      onClick={onAddEvent}
      disabled={addDisabled}
    >
      <FiPlus aria-hidden="true" />
      Add event
    </button>
  </PageHeader>
);

export default CalendarPageHeader;
