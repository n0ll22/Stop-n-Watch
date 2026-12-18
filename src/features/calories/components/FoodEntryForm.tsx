import { FiX } from 'react-icons/fi';
import FoodLookup from './FoodLookup';
import FoodFormFields from './FoodFormFields';
import type { CaloriesPageState } from '../useCaloriesPage';

type Props = { state: CaloriesPageState };

const FoodEntryForm = ({ state }: Props) => {
  const { formMode, lookupProduct, editingId, catalogFieldsLocked, closeForm, saveFood } = state;

  return (
    <form className="inset-panel calories-form" onSubmit={saveFood}>
      <div className="calories-form-heading">
        <div>
          <h2>{editingId ? 'Edit food entry' : formMode === 'manual' ? 'Add food manually' : 'Look up a food'}</h2>
          <p>
            {catalogFieldsLocked ? 'Catalog food details are read-only. You can change the amount, date, and time.' : 'Calories and nutrients are stored per 100 g; adjust the amount you ate.'}
          </p>
        </div>
        <button className="icon-button icon-button--square" type="button" aria-label="Close food form" onClick={closeForm}>
          <FiX aria-hidden="true" />
        </button>
      </div>

      <FoodLookup state={state} />
      {(formMode !== 'lookup' || lookupProduct) && <FoodFormFields state={state} />}
    </form>
  );
};

export default FoodEntryForm;
