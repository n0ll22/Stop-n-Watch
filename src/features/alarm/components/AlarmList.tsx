import { FiBell, FiEdit2, FiTrash2 } from 'react-icons/fi';
import { ALARM_WEEKDAYS, type Alarm } from '../alarms';

type AlarmListProps = {
  alarms: Alarm[];
  onToggle: (alarm: Alarm) => void;
  onEdit: (alarm: Alarm) => void;
  onDelete: (alarm: Alarm) => void;
};

const formatWeekdays = (weekdays: number[]) =>
  ALARM_WEEKDAYS
    .filter((weekday) => weekdays.includes(weekday.value))
    .map((weekday) => weekday.shortLabel)
    .join(', ');

const AlarmList = ({ alarms, onToggle, onEdit, onDelete }: AlarmListProps) => (
  <section className="alarm-list" aria-labelledby="alarm-list-title">
    <header className="alarm-list-heading">
      <div>
        <h2 id="alarm-list-title">Your alarms</h2>
        <p>Sorted by time</p>
      </div>
      <span className="alarm-count">{alarms.length} {alarms.length === 1 ? 'alarm' : 'alarms'}</span>
    </header>

    {alarms.length === 0 ? (
      <div className="inset-panel alarm-empty">
        <FiBell aria-hidden="true" />
        <strong>No alarms yet</strong>
        <span>Add an alarm and choose which days it should ring.</span>
      </div>
    ) : (
      <ul className="alarm-list-items">
        {alarms.map((alarm) => (
          <li
            className={`inset-panel alarm-list-item${alarm.enabled ? '' : ' alarm-list-item--disabled'}`}
            key={alarm.id}
          >
            <div className="alarm-list-main">
              <p className="alarm-list-time">{alarm.time}</p>
              <div className="alarm-list-copy">
                <h3>{alarm.title}</h3>
                <p>{formatWeekdays(alarm.weekdays)}</p>
              </div>
            </div>
            <div className="alarm-list-actions">
              <button
                className={`alarm-enabled-toggle${alarm.enabled ? ' alarm-enabled-toggle--on' : ''}`}
                type="button"
                role="switch"
                aria-checked={alarm.enabled}
                aria-label={`${alarm.enabled ? 'Turn off' : 'Turn on'} ${alarm.title}`}
                onClick={() => onToggle(alarm)}
              >
                <span />
              </button>
              <button
                className="icon-button icon-button--square"
                type="button"
                aria-label={`Edit ${alarm.title}`}
                title="Edit alarm"
                onClick={() => onEdit(alarm)}
              >
                <FiEdit2 aria-hidden="true" />
              </button>
              <button
                className="icon-button icon-button--square icon-button--danger"
                type="button"
                aria-label={`Delete ${alarm.title}`}
                title="Delete alarm"
                onClick={() => onDelete(alarm)}
              >
                <FiTrash2 aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    )}
  </section>
);

export default AlarmList;
