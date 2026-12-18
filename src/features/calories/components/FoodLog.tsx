import { FiEdit2, FiTag, FiTrash2 } from 'react-icons/fi';
import { MEALS } from '../foodLog';
import { caloriesForEntry, displayCalories, formatNutrition } from '../caloriesUtils';
import type { CaloriesPageState } from '../useCaloriesPage';

type Props = { state: Pick<CaloriesPageState, 'selectedDate' | 'dayEntries' | 'openEditForm' | 'requestDelete'> };

const FoodLog = ({ state }: Props) => {
  const { selectedDate, dayEntries, openEditForm, requestDelete } = state;
  return (
    <section className="calories-log" aria-labelledby="calories-log-title">
      <header className="calories-log-heading">
        <div>
          <h2 id="calories-log-title">Food log</h2>
          <p>{selectedDate}</p>
        </div>
      </header>

      {dayEntries.length === 0 ? (
        <div className="inset-panel calories-empty">
          <FiTag aria-hidden="true" />
          <strong>No foods logged for this day</strong>
          <span>Look up a food by barcode or add its nutrition manually.</span>
        </div>
      ) : (
        <div className="calories-meal-list">
          {MEALS.map((meal) => {
            const mealEntries = dayEntries.filter((entry) => entry.meal === meal).sort((first, second) => first.time.localeCompare(second.time));
            if (mealEntries.length === 0) return null;

            const mealTotal = mealEntries.reduce((total, entry) => total + caloriesForEntry(entry), 0);
            return (
              <section className="calories-meal" key={meal} aria-label={`${meal} foods`}>
                <header className="calories-meal-heading">
                  <h3>{meal}</h3>
                  <span>{displayCalories(mealTotal)} kcal</span>
                </header>
                <ul className="calories-food-list">
                  {mealEntries.map((entry) => (
                    <li className="inset-panel calories-food-entry" key={entry.id}>
                      <div className="calories-food-main">
                        <span className="calories-food-time">{entry.time}</span>
                        <div className="calories-food-copy">
                          <h4>{entry.name}</h4>
                          {entry.brand && <p>{entry.brand}</p>}
                          <span>
                            {entry.amountGrams} g · {entry.caloriesPer100g} kcal / 100 g
                          </span>
                          {formatNutrition(entry) && <small>{formatNutrition(entry)}</small>}
                          {entry.barcode && <small>Barcode: {entry.barcode}</small>}
                        </div>
                      </div>
                      <div className="calories-food-actions">
                        <strong>
                          {displayCalories(caloriesForEntry(entry))} <small>kcal</small>
                        </strong>
                        <button className="icon-button icon-button--square" type="button" aria-label={`Edit ${entry.name}`} title="Edit food" onClick={() => openEditForm(entry)}>
                          <FiEdit2 aria-hidden="true" />
                        </button>
                        <button
                          className="icon-button icon-button--square icon-button--danger"
                          type="button"
                          aria-label={`Delete ${entry.name}`}
                          title="Delete food"
                          onClick={() => requestDelete(entry)}
                        >
                          <FiTrash2 aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default FoodLog;
