import { FiSave } from 'react-icons/fi';
import { MEALS, type Meal } from '../foodLog';
import type { CaloriesPageState } from '../useCaloriesPage';

type Props = {
  state: Pick<CaloriesPageState,
    | 'formMode'
    | 'draft'
    | 'setDraft'
    | 'editingId'
    | 'catalogFieldsLocked'
    | 'closeForm'
  >;
};

const FoodFormFields = ({ state }: Props) => {
  const {
    formMode,
    draft,
    setDraft,
    editingId,
    catalogFieldsLocked,
    closeForm,
  } = state;

  return (
    <div className="calories-form-fields">
      {formMode !== 'lookup' && (
        <label className="calories-field">
          <span>Barcode (optional)</span>
          <input
            className="field-control"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={draft.barcode}
            readOnly={catalogFieldsLocked}
            onChange={(event) => setDraft({ ...draft, barcode: event.currentTarget.value })}
            placeholder="8–14 digits"
          />
        </label>
      )}
      <label className="calories-field">
        <span>Food name</span>
        <input
          className="field-control"
          type="text"
          maxLength={100}
          required
          value={draft.name}
          readOnly={catalogFieldsLocked}
          onChange={(event) => setDraft({ ...draft, name: event.currentTarget.value })}
        />
      </label>
      <label className="calories-field">
        <span>Brand (optional)</span>
        <input
          className="field-control"
          type="text"
          maxLength={100}
          value={draft.brand}
          readOnly={catalogFieldsLocked}
          onChange={(event) => setDraft({ ...draft, brand: event.currentTarget.value })}
        />
      </label>
      <label className="calories-field">
        <span>Calories per 100 g</span>
        <input
          className="field-control"
          type="number"
          min="0"
          step="0.1"
          required
          value={draft.caloriesPer100g}
          readOnly={catalogFieldsLocked}
          onChange={(event) => setDraft({ ...draft, caloriesPer100g: event.currentTarget.value })}
        />
      </label>
      <label className="calories-field">
        <span>Amount eaten (g)</span>
        <input
          className="field-control"
          type="number"
          min="0.1"
          step="0.1"
          required
          value={draft.amountGrams}
          onChange={(event) => setDraft({ ...draft, amountGrams: event.currentTarget.value })}
        />
      </label>
      <label className="calories-field">
        <span>Meal</span>
        <select className="field-control" value={draft.meal} disabled={catalogFieldsLocked} onChange={(event) => setDraft({ ...draft, meal: event.currentTarget.value as Meal })}>
          {MEALS.map((meal) => (
            <option key={meal} value={meal}>
              {meal}
            </option>
          ))}
        </select>
      </label>
      <label className="calories-field">
        <span>Date</span>
        <input className="field-control" type="date" required value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.currentTarget.value })} />
      </label>
      <label className="calories-field">
        <span>Time</span>
        <input className="field-control" type="time" required value={draft.time} onChange={(event) => setDraft({ ...draft, time: event.currentTarget.value })} />
      </label>
      <fieldset className="calories-macros">
        <legend>Nutrition per 100 g (optional)</legend>
        {(
          [
            ['Carbohydrates (g)', 'carbohydratesPer100g'],
            ['Protein (g)', 'proteinPer100g'],
            ['Fat (g)', 'fatPer100g'],
            ['Fibre (g)', 'fiberPer100g'],
            ['Sugar (g)', 'sugarPer100g'],
          ] as const
        ).map(([label, key]) => (
          <label className="calories-field" key={key}>
            <span>{label}</span>
            <input
              className="field-control"
              type="number"
              min="0"
              step="0.1"
              value={draft[key]}
              readOnly={catalogFieldsLocked}
              onChange={(event) => setDraft({ ...draft, [key]: event.currentTarget.value })}
            />
          </label>
        ))}
      </fieldset>
      <div className="calories-form-actions">
        <button className="button" type="button" onClick={closeForm}>
          Cancel
        </button>
        <button className="button button--primary" type="submit">
          <FiSave aria-hidden="true" />
          {editingId ? 'Save changes' : 'Add to log'}
        </button>
      </div>
    </div>
  );
};

export default FoodFormFields;
