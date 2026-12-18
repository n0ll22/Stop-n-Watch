import { useState, type FormEvent } from 'react';
import AlertPopup from '../../shared/components/AlertPopup/AlertPopup';
import {
  readAlarms,
  saveAlarms,
  type Alarm,
} from './alarms';
import AlarmForm, { type AlarmDraft } from './components/AlarmForm';
import AlarmList from './components/AlarmList';
import AlarmPageHeader from './components/AlarmPageHeader';
import Ringtones from '../../shared/data/ringtones.json';
import './AlarmPage.css';

const sortAlarms = (alarms: Alarm[]) =>
  [...alarms].sort((first, second) =>
    first.time.localeCompare(second.time) ||
    first.title.localeCompare(second.title) ||
    first.id.localeCompare(second.id),
  );

const createEmptyDraft = (): AlarmDraft => {
  const nextMinute = new Date(Date.now() + 60_000);
  return {
    title: '',
    time: `${String(nextMinute.getHours()).padStart(2, '0')}:${String(nextMinute.getMinutes()).padStart(2, '0')}`,
    weekdays: [nextMinute.getDay()],
    ringtone: Ringtones.ringtones.Departure,
  };
};

const readInitialAlarms = () => {
  try {
    return { alarms: sortAlarms(readAlarms()), error: '' };
  } catch (error) {
    return {
      alarms: [] as Alarm[],
      error: error instanceof Error ? error.message : 'Saved alarms could not be loaded.',
    };
  }
};

const AlarmPage = () => {
  const [initialData] = useState(readInitialAlarms);
  const [alarms, setAlarms] = useState<Alarm[]>(initialData.alarms);
  const storageError = initialData.error;
  const [draft, setDraft] = useState<AlarmDraft>(createEmptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Alarm | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
  };

  const openNewForm = () => {
    setDraft(createEmptyDraft());
    setEditingId(null);
    setFormOpen(true);
    setError('');
    setNotice('');
  };

  const openEditForm = (alarm: Alarm) => {
    setDraft({
      title: alarm.title,
      time: alarm.time,
      weekdays: [...alarm.weekdays],
      ringtone: alarm.ringtone,
    });
    setEditingId(alarm.id);
    setFormOpen(true);
    setError('');
    setNotice('');
  };

  const saveAlarm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice('');

    const title = draft.title.trim();
    if (!title) {
      setError('Enter a title for this alarm.');
      return;
    }
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(draft.time)) {
      setError('Enter a valid alarm time.');
      return;
    }
    if (draft.weekdays.length === 0) {
      setError('Choose at least one weekday.');
      return;
    }

    const previousAlarm = alarms.find((alarm) => alarm.id === editingId);
    const alarm: Alarm = {
      id: editingId ?? crypto.randomUUID(),
      title,
      time: draft.time,
      weekdays: [...new Set(draft.weekdays)].sort((first, second) => first - second),
      ringtone: draft.ringtone,
      enabled: previousAlarm?.enabled ?? true,
    };
    const nextAlarms = sortAlarms([
      ...alarms.filter((item) => item.id !== alarm.id),
      alarm,
    ]);

    try {
      await saveAlarms(nextAlarms);
      setAlarms(nextAlarms);
      closeForm();
      setNotice(editingId ? 'Alarm updated.' : 'Alarm added.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'The alarm could not be saved.');
    }
  };

  const toggleAlarm = async (alarm: Alarm) => {
    const nextAlarms = sortAlarms(alarms.map((item) =>
      item.id === alarm.id ? { ...item, enabled: !item.enabled } : item,
    ));

    try {
      await saveAlarms(nextAlarms);
      setAlarms(nextAlarms);
      setError('');
      setNotice(`Alarm ${alarm.enabled ? 'turned off' : 'turned on'}.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'The alarm setting could not be saved.');
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const nextAlarms = alarms.filter((alarm) => alarm.id !== pendingDelete.id);

    try {
      await saveAlarms(nextAlarms);
      setAlarms(nextAlarms);
      setPendingDelete(null);
      setNotice('Alarm deleted.');
      setError('');
    } catch (deleteError) {
      setPendingDelete(null);
      setError(deleteError instanceof Error ? deleteError.message : 'The alarm could not be deleted.');
    }
  };

  const requestDelete = (alarm: Alarm) => {
    setPendingDelete(alarm);
    setError('');
    setNotice('');
  };

  return (
    <main className="page-shell">
      <section className="surface-card page-card alarm-card" aria-labelledby="alarm-page-title">
        <AlarmPageHeader addDisabled={Boolean(storageError)} onAddAlarm={openNewForm} />

        {storageError && <p className="alarm-message alarm-message--error" role="alert">{storageError}</p>}
        {error && <p className="alarm-message alarm-message--error" role="alert">{error}</p>}
        {notice && <p className="alarm-message alarm-message--success" role="status">{notice}</p>}

        {formOpen && (
          <AlarmForm
            draft={draft}
            editing={Boolean(editingId)}
            onDraftChange={setDraft}
            onClose={closeForm}
            onSubmit={saveAlarm}
          />
        )}

        <AlarmList
          alarms={alarms}
          onToggle={toggleAlarm}
          onEdit={openEditForm}
          onDelete={requestDelete}
        />
      </section>

      {pendingDelete && (
        <AlertPopup
          eyebrow="Alarms"
          title="Delete alarm?"
          description={`Delete "${pendingDelete.title}" at ${pendingDelete.time}? This cannot be undone.`}
          confirmLabel="Delete"
          cancelLabel="Cancel"
          onDismiss={() => setPendingDelete(null)}
          onConfirm={confirmDelete}
        />
      )}
    </main>
  );
};

export default AlarmPage;
