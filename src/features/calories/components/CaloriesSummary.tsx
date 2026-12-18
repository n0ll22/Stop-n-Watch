import type { CaloriesPageState } from '../useCaloriesPage';
import { displayCalories, formatDailyNutrient } from '../caloriesUtils';

type Props = { state: Pick<CaloriesPageState, 'selectedDate' | 'setSelectedDate' | 'dayEntries' | 'dayTotal' | 'dailyNutrients'> };

const CaloriesSummary = ({ state }: Props) => {
  const { selectedDate, setSelectedDate, dayEntries, dayTotal, dailyNutrients } = state;
  return (
    <>
      <div className="calories-day-summary">
        <label className="calories-date-field">
          <span>Log date</span>
          <input className="field-control" type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.currentTarget.value)} />
        </label>
        <div className="inset-panel calories-total">
          <span>Daily calories</span>
          <strong>
            {displayCalories(dayTotal)} <small>kcal</small>
          </strong>
          <p>
            {dayEntries.length} {dayEntries.length === 1 ? 'food' : 'foods'} logged
          </p>
        </div>
      </div>

      <section className="calories-nutrition" aria-label="Daily nutrition summary">
        <header className="calories-nutrition-heading">
          <div>
            <h2>Nutrition summary</h2>
            <p>Totals for {selectedDate}</p>
          </div>
        </header>
        <div className="calories-nutrition-grid">
          {(
            [
              ['Protein', 'proteinPer100g'],
              ['Carbs', 'carbohydratesPer100g'],
              ['Fat', 'fatPer100g'],
              ['Fibre', 'fiberPer100g'],
              ['Sugar', 'sugarPer100g'],
            ] as const
          ).map(([label, key]) => {
            const summary = dailyNutrients[key];
            return (
              <article className="calories-nutrition-stat" key={key} data-nutrient={key}>
                <span>{label}</span>
                <strong>{formatDailyNutrient(summary)}</strong>
                <small>{summary.value === null ? 'No data' : summary.partial ? 'Partial data' : 'Daily total'}</small>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
};

export default CaloriesSummary;
