import { FiBell, FiPlus } from 'react-icons/fi';
import PageHeader from '../../../shared/components/PageHeader/PageHeader';

type AlarmPageHeaderProps = {
  addDisabled: boolean;
  onAddAlarm: () => void;
};

const AlarmPageHeader = ({ addDisabled, onAddAlarm }: AlarmPageHeaderProps) => (
  <>
    <PageHeader
      eyebrow="Your daily routine"
      title="Alarms"
      titleId="alarm-page-title"
      description={<p className="alarm-description">Set recurring alarms for the days you choose.</p>}
      className="alarm-header"
    >
      <span className="icon-tile alarm-header-icon" aria-hidden="true">
        <FiBell />
      </span>
    </PageHeader>

    <div className="alarm-actions">
      <button
        className="button button--primary"
        type="button"
        onClick={onAddAlarm}
        disabled={addDisabled}
      >
        <FiPlus aria-hidden="true" />
        Add alarm
      </button>
      <p>Alarms ring while this app is open.</p>
    </div>
  </>
);

export default AlarmPageHeader;
