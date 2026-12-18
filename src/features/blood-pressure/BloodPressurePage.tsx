import { useState, type FormEvent } from 'react';
import { FiActivity, FiEdit2, FiHeart, FiPlus, FiSave, FiTrash2, FiX } from 'react-icons/fi';
import AlertPopup from '../../shared/components/AlertPopup/AlertPopup';
import {
  readBloodPressureReadings,
  saveBloodPressureReadings,
  type BloodPressureReading,
} from './bloodPressureReadings';
import './BloodPressurePage.css';

type ReadingDraft = {
  systolic: string;
  diastolic: string;
  pulse: string;
  date: string;
  time: string;
};

const getLocalDate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const getLocalTime = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};

const createEmptyDraft = (): ReadingDraft => ({
  systolic: '',
  diastolic: '',
  pulse: '',
  date: getLocalDate(),
  time: getLocalTime(),
});

const sortReadings = (readings: BloodPressureReading[]) =>
  [...readings].sort(
    (first, second) =>
      second.date.localeCompare(first.date) ||
      second.time.localeCompare(first.time) ||
      second.id.localeCompare(first.id),
  );

const formatHungarianDate = (date: string) =>
  `${date.slice(0, 4)}.${date.slice(5, 7)}.${date.slice(8, 10)}`;

const readInitialReadings = () => {
  try {
    return { readings: sortReadings(readBloodPressureReadings()), error: '' };
  } catch (error) {
    return {
      readings: [] as BloodPressureReading[],
      error: error instanceof Error ? error.message : 'Blood pressure readings could not be loaded.',
    };
  }
};

const BloodPressurePage = () => {
  const [initialData] = useState(readInitialReadings);
  const [readings, setReadings] = useState<BloodPressureReading[]>(initialData.readings);
  const storageError = initialData.error;
  const [draft, setDraft] = useState<ReadingDraft>(createEmptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<BloodPressureReading | null>(null);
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

  const openEditForm = (reading: BloodPressureReading) => {
    setDraft({
      systolic: String(reading.systolic),
      diastolic: String(reading.diastolic),
      pulse: reading.pulse === null ? '' : String(reading.pulse),
      date: reading.date,
      time: reading.time,
    });
    setEditingId(reading.id);
    setFormOpen(true);
    setError('');
    setNotice('');
  };

  const saveReading = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice('');

    const systolic = Number(draft.systolic);
    const diastolic = Number(draft.diastolic);
    const pulse = draft.pulse === '' ? null : Number(draft.pulse);
    if (
      !Number.isInteger(systolic) || systolic <= 0 ||
      !Number.isInteger(diastolic) || diastolic <= 0 ||
      (pulse !== null && (!Number.isInteger(pulse) || pulse <= 0))
    ) {
      setError('Enter positive whole numbers for systolic, diastolic, and pulse.');
      return;
    }
    if (!draft.date || !draft.time || Number.isNaN(new Date(`${draft.date}T${draft.time}`).getTime())) {
      setError('Enter a valid date and time for this reading.');
      return;
    }

    const reading: BloodPressureReading = {
      id: editingId ?? crypto.randomUUID(),
      systolic,
      diastolic,
      pulse,
      date: draft.date,
      time: draft.time,
    };
    const nextReadings = sortReadings([
      ...readings.filter((item) => item.id !== reading.id),
      reading,
    ]);

    try {
      await saveBloodPressureReadings(nextReadings);
      setReadings(nextReadings);
      closeForm();
      setNotice(editingId ? 'Reading updated.' : 'Reading added.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'The reading could not be saved.');
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const nextReadings = readings.filter((reading) => reading.id !== pendingDelete.id);
    try {
      await saveBloodPressureReadings(nextReadings);
      setReadings(nextReadings);
      setPendingDelete(null);
      setNotice('Reading deleted.');
      setError('');
    } catch (deleteError) {
      setPendingDelete(null);
      setError(deleteError instanceof Error ? deleteError.message : 'The reading could not be deleted.');
    }
  };

  return (
    <main className="page-shell">
      <section className="surface-card page-card blood-pressure-card" aria-labelledby="blood-pressure-title">
        <header className="page-header blood-pressure-header">
          <div>
            <p className="eyebrow">Your health log</p>
            <h1 className="page-title" id="blood-pressure-title">Blood pressure</h1>
            <p className="blood-pressure-description">
              Manually record your blood pressure and pulse measurements.
            </p>
          </div>
          <span className="icon-tile blood-pressure-header-icon" aria-hidden="true">
            <FiHeart />
          </span>
        </header>

        <div className="blood-pressure-actions">
          <button
            className="button button--primary"
            type="button"
            onClick={openNewForm}
            disabled={Boolean(storageError)}
          >
            <FiPlus aria-hidden="true" />
            Add reading
          </button>
        </div>

        {storageError && <p className="blood-pressure-message blood-pressure-message--error" role="alert">{storageError}</p>}
        {error && <p className="blood-pressure-message blood-pressure-message--error" role="alert">{error}</p>}
        {notice && <p className="blood-pressure-message blood-pressure-message--success" role="status">{notice}</p>}

        {formOpen && (
          <form className="inset-panel blood-pressure-form" onSubmit={saveReading}>
            <div className="blood-pressure-form-heading">
              <div>
                <h2>{editingId ? 'Edit reading' : 'Add a reading'}</h2>
                <p>Blood pressure is recorded in mmHg; pulse is optional.</p>
              </div>
              <button
                className="icon-button icon-button--square"
                type="button"
                aria-label="Close reading form"
                onClick={closeForm}
              >
                <FiX aria-hidden="true" />
              </button>
            </div>
            <div className="blood-pressure-fields">
              <label className="blood-pressure-field">
                <span>Systolic (mmHg)</span>
                <input
                  className="field-control"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={draft.systolic}
                  onChange={(event) => setDraft({ ...draft, systolic: event.currentTarget.value })}
                  placeholder="e.g. 120"
                />
              </label>
              <label className="blood-pressure-field">
                <span>Diastolic (mmHg)</span>
                <input
                  className="field-control"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={draft.diastolic}
                  onChange={(event) => setDraft({ ...draft, diastolic: event.currentTarget.value })}
                  placeholder="e.g. 80"
                />
              </label>
              <label className="blood-pressure-field">
                <span>Pulse (bpm, optional)</span>
                <input
                  className="field-control"
                  type="number"
                  min="1"
                  step="1"
                  value={draft.pulse}
                  onChange={(event) => setDraft({ ...draft, pulse: event.currentTarget.value })}
                  placeholder="e.g. 72"
                />
              </label>
              <label className="blood-pressure-field">
                <span>Date</span>
                <input
                  className="field-control"
                  type="date"
                  required
                  value={draft.date}
                  onChange={(event) => setDraft({ ...draft, date: event.currentTarget.value })}
                />
              </label>
              <label className="blood-pressure-field">
                <span>Time</span>
                <input
                  className="field-control"
                  type="time"
                  required
                  value={draft.time}
                  onChange={(event) => setDraft({ ...draft, time: event.currentTarget.value })}
                />
              </label>
              <div className="blood-pressure-form-actions">
                <button className="button" type="button" onClick={closeForm}>Cancel</button>
                <button className="button button--primary" type="submit">
                  <FiSave aria-hidden="true" />
                  {editingId ? 'Save changes' : 'Add reading'}
                </button>
              </div>
            </div>
          </form>
        )}

        <section className="blood-pressure-list" aria-labelledby="blood-pressure-readings-title">
          <header className="blood-pressure-list-heading">
            <div>
              <h2 id="blood-pressure-readings-title">Readings</h2>
              <p>Newest first</p>
            </div>
            <span className="blood-pressure-count">
              {readings.length} {readings.length === 1 ? 'reading' : 'readings'}
            </span>
          </header>

          <div className="data-table-wrap blood-pressure-table-wrap">
            <table className="data-table blood-pressure-table">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Time</th>
                  <th scope="col">Blood pressure</th>
                  <th scope="col">Pulse</th>
                  <th scope="col"><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {readings.length === 0 ? (
                  <tr>
                    <td className="blood-pressure-empty" colSpan={5}>
                      <FiActivity aria-hidden="true" />
                      <strong>No readings yet</strong>
                      <span>Add your first blood pressure reading by hand.</span>
                    </td>
                  </tr>
                ) : (
                  readings.map((reading) => (
                    <tr key={reading.id}>
                      <td>{formatHungarianDate(reading.date)}</td>
                      <td>{reading.time}</td>
                      <td>
                        <strong className="blood-pressure-value">
                          {reading.systolic}/{reading.diastolic} <span>mmHg</span>
                        </strong>
                      </td>
                      <td>{reading.pulse === null ? '—' : `${reading.pulse} bpm`}</td>
                      <td>
                        <div className="blood-pressure-row-actions">
                          <button
                            className="icon-button icon-button--square"
                            type="button"
                            aria-label={`Edit ${reading.systolic} over ${reading.diastolic} reading from ${reading.date}`}
                            title="Edit reading"
                            onClick={() => openEditForm(reading)}
                          >
                            <FiEdit2 aria-hidden="true" />
                          </button>
                          <button
                            className="icon-button icon-button--square icon-button--danger"
                            type="button"
                            aria-label={`Delete ${reading.systolic} over ${reading.diastolic} reading from ${reading.date}`}
                            title="Delete reading"
                            onClick={() => {
                              setPendingDelete(reading);
                              setError('');
                              setNotice('');
                            }}
                          >
                            <FiTrash2 aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </section>

      {pendingDelete && (
        <AlertPopup
          eyebrow="Blood pressure log"
          title="Delete reading?"
          description={`Delete the ${pendingDelete.systolic}/${pendingDelete.diastolic} mmHg reading from ${formatHungarianDate(pendingDelete.date)} at ${pendingDelete.time}? This cannot be undone.`}
          confirmLabel="Delete"
          cancelLabel="Cancel"
          onDismiss={() => setPendingDelete(null)}
          onConfirm={confirmDelete}
        />
      )}
    </main>
  );
};

export default BloodPressurePage;
