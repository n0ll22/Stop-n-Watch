import { FiPlus, FiTag } from 'react-icons/fi';
import AlertPopup from '../../shared/components/AlertPopup/AlertPopup';
import CaloriesSummary from './components/CaloriesSummary';
import FoodEntryForm from './components/FoodEntryForm';
import FoodLog from './components/FoodLog';
import { useCaloriesPage } from './useCaloriesPage';
import './CaloriesPage.css';

const CaloriesPage = () => {
  const state = useCaloriesPage();
  const { formOpen, pendingDelete, setPendingDelete, error, notice, storageError, openLookupForm, openManualForm, confirmDelete } = state;

  return (
    <main className="page-shell">
      <section className="surface-card page-card calories-card" aria-labelledby="calories-title">
        <header className="page-header calories-header">
          <div>
            <p className="eyebrow">Food and nutrition</p>
            <h1 className="page-title" id="calories-title">
              Calories
            </h1>
            <p className="calories-description">Log meals, search foods, and review your daily nutrition.</p>
          </div>
          <span className="icon-tile calories-header-icon" aria-hidden="true">
            <FiTag />
          </span>
        </header>

        <CaloriesSummary state={state} />

        <div className="calories-actions">
          <button className="button button--primary" type="button" onClick={openLookupForm} disabled={Boolean(storageError)}>
            <FiTag aria-hidden="true" />
            Add +
          </button>
          <button className="button" type="button" onClick={openManualForm} disabled={Boolean(storageError)}>
            <FiPlus aria-hidden="true" />
            Add manually
          </button>
        </div>

        {storageError && (
          <p className="calories-message calories-message--error" role="alert">
            {storageError}
          </p>
        )}
        {error && (
          <p className="calories-message calories-message--error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="calories-message calories-message--success" role="status">
            {notice}
          </p>
        )}

        {formOpen && <FoodEntryForm state={state} />}

        <FoodLog state={state} />
      </section>

      {pendingDelete && (
        <AlertPopup
          eyebrow="Calorie log"
          title="Delete food entry?"
          description={`Delete "${pendingDelete.name}" from ${pendingDelete.date} at ${pendingDelete.time}? This cannot be undone.`}
          confirmLabel="Delete"
          cancelLabel="Cancel"
          onDismiss={() => setPendingDelete(null)}
          onConfirm={confirmDelete}
        />
      )}
    </main>
  );
};

export default CaloriesPage;
