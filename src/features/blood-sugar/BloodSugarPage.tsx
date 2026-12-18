import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  FiActivity,
  FiDownload,
  FiDroplet,
  FiEdit2,
  FiPlus,
  FiSave,
  FiTrash2,
  FiUpload,
  FiX,
} from 'react-icons/fi';
import AlertPopup from '../../shared/components/AlertPopup/AlertPopup';
import './BloodSugarPage.css';

type ReadingState = '' | 'fasted' | 'full' | 'half fasted' | 'exercised';

type BloodSugarReading = {
  id: string;
  glucose: string;
  state: ReadingState;
  date: string;
  time: string;
  weekday: string;
};

type ReadingDraft = {
  glucose: string;
  state: ReadingState;
  date: string;
  time: string;
};

const stateOptions: { value: ReadingState; label: string }[] = [
  { value: '', label: 'Not specified' },
  { value: 'fasted', label: 'Fasted' },
  { value: 'full', label: 'Full' },
  { value: 'half fasted', label: 'Half fasted' },
  { value: 'exercised', label: 'Exercised' },
];

const getLocalDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getLocalTime = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};

const sortReadings = (readings: BloodSugarReading[]) =>
  [...readings].sort(
    (first, second) =>
      second.date.localeCompare(first.date) ||
      second.time.localeCompare(first.time) ||
      second.id.localeCompare(first.id),
  );

const formatHungarianDate = (date: string) =>
  `${date.slice(0, 4)}.${date.slice(5, 7)}.${date.slice(8, 10)}`;

const isReading = (value: unknown): value is BloodSugarReading => {
  if (typeof value !== 'object' || value === null) return false;
  const reading = value as Record<string, unknown>;
  return (
    typeof reading.id === 'string' &&
    typeof reading.glucose === 'string' &&
    typeof reading.state === 'string' &&
    typeof reading.date === 'string' &&
    typeof reading.time === 'string' &&
    typeof reading.weekday === 'string'
  );
};

const parseApiResponse = async (
  response: Response,
): Promise<{ records: BloodSugarReading[]; imported?: number; duplicates?: number }> => {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error('The local data service returned an unreadable response.');
  }

  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new Error('The local data service returned an unexpected response.');
  }
  const result = payload as Record<string, unknown>;

  if (!response.ok) {
    throw new Error(
      typeof result.error === 'string' ? result.error : 'The request could not be completed.',
    );
  }
  if (!Array.isArray(result.records) || !result.records.every(isReading)) {
    throw new Error('The local data service returned invalid reading data.');
  }

  return {
    records: result.records,
    imported: typeof result.imported === 'number' ? result.imported : undefined,
    duplicates: typeof result.duplicates === 'number' ? result.duplicates : undefined,
  };
};

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'An unexpected error occurred.';

const BloodSugarPage = () => {
  const [readings, setReadings] = useState<BloodSugarReading[]>([]);
  const [draft, setDraft] = useState<ReadingDraft>({
    glucose: '',
    state: '',
    date: getLocalDate(),
    time: getLocalTime(),
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<BloodSugarReading | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    const loadReadings = async () => {
      try {
        const response = await fetch('/api/readings');
        const result = await parseApiResponse(response);
        if (active) setReadings(sortReadings(result.records));
      } catch (loadError) {
        if (active) setError(errorMessage(loadError));
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadReadings();
    return () => {
      active = false;
    };
  }, []);

  const openNewForm = () => {
    setEditingId(null);
    setDraft({
      glucose: '',
      state: '',
      date: getLocalDate(),
      time: getLocalTime(),
    });
    setFormOpen(true);
    setError('');
    setNotice('');
  };

  const openEditForm = (reading: BloodSugarReading) => {
    setEditingId(reading.id);
    setDraft({
      glucose: reading.glucose,
      state: reading.state,
      date: reading.date,
      time: reading.time,
    });
    setFormOpen(true);
    setError('');
    setNotice('');
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
  };

  const saveReading = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    try {
      const response = await fetch(
        editingId ? `/api/readings/${editingId}` : '/api/readings',
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(draft),
        },
      );
      const result = await parseApiResponse(response);
      setReadings(sortReadings(result.records));
      closeForm();
      setNotice(editingId ? 'Reading updated.' : 'Reading added.');
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const uploadPdf = async (event: FormEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Choose a PDF file to import.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    setUploading(true);
    setError('');
    setNotice('');

    try {
      const response = await fetch('/api/import', { method: 'POST', body: formData });
      const result = await parseApiResponse(response);
      setReadings(sortReadings(result.records));
      setNotice(
        `Imported ${result.imported ?? 0} new reading(s); skipped ${result.duplicates ?? 0} duplicate(s).`,
      );
    } catch (uploadError) {
      setError(errorMessage(uploadError));
    } finally {
      setUploading(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const reading = pendingDelete;
    setDeletingId(reading.id);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/readings/${reading.id}`, { method: 'DELETE' });
      const result = await parseApiResponse(response);
      setReadings(sortReadings(result.records));
      setNotice('Reading deleted.');
      setPendingDelete(null);
    } catch (deleteError) {
      setError(errorMessage(deleteError));
      setPendingDelete(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="page-shell">
      <section className="surface-card page-card blood-sugar-card" aria-labelledby="blood-sugar-title">
        <header className="page-header blood-sugar-header">
          <div>
            <p className="eyebrow">Your health log</p>
            <h1 className="page-title" id="blood-sugar-title">Blood sugar</h1>
            <p className="blood-sugar-description">
              Import meter readings or add and manage them by hand.
            </p>
          </div>
          <span className="icon-tile blood-sugar-header-icon" aria-hidden="true">
            <FiDroplet />
          </span>
        </header>

        <div className="blood-sugar-actions">
          <input
            ref={fileInputRef}
            className="blood-sugar-file-input"
            type="file"
            accept=".pdf,application/pdf"
            aria-label="Choose a blood sugar PDF to import"
            onChange={uploadPdf}
          />
          <button
            className="button button--primary"
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            <FiUpload aria-hidden="true" />
            {uploading ? 'Importing PDF…' : 'Upload PDF'}
          </button>
          <button className="button" type="button" onClick={openNewForm}>
            <FiPlus aria-hidden="true" />
            Add reading
          </button>
          <a className="button blood-sugar-export" href="/api/readings.csv">
            <FiDownload aria-hidden="true" />
            Download CSV
          </a>
        </div>

        {error && <p className="blood-sugar-message blood-sugar-message--error" role="alert">{error}</p>}
        {notice && <p className="blood-sugar-message blood-sugar-message--success" role="status">{notice}</p>}

        {formOpen && (
          <form className="inset-panel blood-sugar-form" onSubmit={saveReading}>
            <div className="blood-sugar-form-heading">
              <div>
                <h2>{editingId ? 'Edit reading' : 'Add a reading'}</h2>
                <p>Weekday is filled in automatically from the date.</p>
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
            <div className="blood-sugar-fields">
              <label className="blood-sugar-field">
                <span>Glucose level</span>
                <input
                  className="field-control"
                  type="number"
                  min="0.1"
                  step="any"
                  required
                  value={draft.glucose}
                  onChange={(event) => setDraft({ ...draft, glucose: event.target.value })}
                  placeholder="e.g. 6.6"
                />
              </label>
              <label className="blood-sugar-field">
                <span>Measurement state</span>
                <select
                  className="field-control"
                  value={draft.state}
                  onChange={(event) =>
                    setDraft({ ...draft, state: event.target.value as ReadingState })
                  }
                >
                  {stateOptions.map((option) => (
                    <option key={option.value || 'unspecified'} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="blood-sugar-field">
                <span>Date</span>
                <input
                  className="field-control"
                  type="date"
                  required
                  value={draft.date}
                  onChange={(event) => setDraft({ ...draft, date: event.target.value })}
                />
              </label>
              <label className="blood-sugar-field">
                <span>Time</span>
                <input
                  className="field-control"
                  type="time"
                  required
                  value={draft.time}
                  onChange={(event) => setDraft({ ...draft, time: event.target.value })}
                />
              </label>
              <div className="blood-sugar-form-actions">
                <button className="button" type="button" onClick={closeForm} disabled={saving}>
                  Cancel
                </button>
                <button className="button button--primary" type="submit" disabled={saving}>
                  <FiSave aria-hidden="true" />
                  {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add reading'}
                </button>
              </div>
            </div>
          </form>
        )}

        <section className="blood-sugar-list" aria-labelledby="readings-title">
          <header className="blood-sugar-list-heading">
            <div>
              <h2 id="readings-title">Readings</h2>
              <p>Newest first</p>
            </div>
            <span className="blood-sugar-count">
              {readings.length} {readings.length === 1 ? 'reading' : 'readings'}
            </span>
          </header>

          <div className="data-table-wrap blood-sugar-table-wrap">
            <table className="data-table blood-sugar-table">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Time</th>
                  <th scope="col">Weekday</th>
                  <th scope="col">Glucose</th>
                  <th scope="col">State</th>
                  <th scope="col"><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td className="blood-sugar-empty" colSpan={6}>Loading readings…</td></tr>
                ) : readings.length === 0 ? (
                  <tr>
                    <td className="blood-sugar-empty" colSpan={6}>
                      <FiActivity aria-hidden="true" />
                      <strong>No readings yet</strong>
                      <span>Upload a PDF or add your first reading.</span>
                    </td>
                  </tr>
                ) : (
                  readings.map((reading) => (
                    <tr key={reading.id}>
                      <td>{formatHungarianDate(reading.date)}</td>
                      <td>{reading.time || '—'}</td>
                      <td>{reading.weekday}</td>
                      <td><strong className="blood-sugar-value">{reading.glucose}</strong></td>
                      <td>
                        <span className={`blood-sugar-state${reading.state ? ' is-set' : ''}`}>
                          {stateOptions.find((option) => option.value === reading.state)?.label ?? 'Not specified'}
                        </span>
                      </td>
                      <td>
                        <div className="blood-sugar-row-actions">
                          <button
                            className="icon-button icon-button--square"
                            type="button"
                            aria-label={`Edit ${reading.glucose} reading from ${reading.date}`}
                            title="Edit reading"
                            onClick={() => openEditForm(reading)}
                          >
                            <FiEdit2 aria-hidden="true" />
                          </button>
                          <button
                            className="icon-button icon-button--square icon-button--danger"
                            type="button"
                            aria-label={`Delete ${reading.glucose} reading from ${reading.date}`}
                            title="Delete reading"
                            disabled={deletingId === reading.id}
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
          eyebrow="Blood sugar log"
          title="Delete reading?"
          description={`Delete the ${pendingDelete.glucose} reading from ${formatHungarianDate(pendingDelete.date)} at ${pendingDelete.time || 'unknown time'}? This cannot be undone.`}
          confirmLabel={deletingId ? 'Deleting…' : 'Delete'}
          cancelLabel="Cancel"
          confirmDisabled={deletingId !== null}
          onDismiss={() => setPendingDelete(null)}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </main>
  );
};

export default BloodSugarPage;
