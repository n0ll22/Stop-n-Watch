import { readFoodLog, type FoodLogEntry } from './foodLog';
import type { FoodProduct } from './foodLookup';
import type { FoodDraft } from './caloriesTypes';

export const getLocalDate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const getLocalTime = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};

export const createEmptyDraft = (date = getLocalDate()): FoodDraft => ({
  barcode: '',
  name: '',
  brand: '',
  caloriesPer100g: '',
  proteinPer100g: '',
  carbohydratesPer100g: '',
  fatPer100g: '',
  fiberPer100g: '',
  sugarPer100g: '',
  amountGrams: '100',
  meal: 'Breakfast',
  date,
  time: getLocalTime(),
});

export const sortFoodLog = (entries: FoodLogEntry[]) =>
  [...entries].sort((first, second) => second.date.localeCompare(first.date) || second.time.localeCompare(first.time) || second.id.localeCompare(first.id));

export const readInitialFoodLog = () => {
  try {
    return { entries: sortFoodLog(readFoodLog()), error: '' };
  } catch (error) {
    return {
      entries: [] as FoodLogEntry[],
      error: error instanceof Error ? error.message : 'Food entries could not be loaded.',
    };
  }
};

export const caloriesForEntry = (entry: Pick<FoodLogEntry, 'caloriesPer100g' | 'amountGrams'>) => (entry.caloriesPer100g * entry.amountGrams) / 100;

export const displayCalories = (calories: number) => Math.round(calories).toLocaleString();

type DailyNutrientKey = 'proteinPer100g' | 'carbohydratesPer100g' | 'fatPer100g' | 'fiberPer100g' | 'sugarPer100g';

export const getDailyNutrientTotal = (entries: FoodLogEntry[], key: DailyNutrientKey) => {
  const amounts = entries.flatMap((entry) => {
    const per100g = entry[key];
    return per100g === null ? [] : [(per100g * entry.amountGrams) / 100];
  });
  return {
    value: amounts.length ? amounts.reduce((total, amount) => total + amount, 0) : null,
    partial: amounts.length > 0 && amounts.length < entries.length,
  };
};

export const formatDailyNutrient = (summary: ReturnType<typeof getDailyNutrientTotal>) => (summary.value === null ? '—' : `${summary.partial ? '≥ ' : ''}${summary.value.toFixed(1)} g`);

export const savedFoodToProduct = (entry: FoodLogEntry): FoodProduct => ({
  barcode: entry.barcode ?? '',
  name: entry.name,
  brand: entry.brand,
  servingSize: '',
  servingQuantity: null,
  caloriesPer100g: entry.caloriesPer100g,
  proteinPer100g: entry.proteinPer100g,
  carbohydratesPer100g: entry.carbohydratesPer100g,
  fatPer100g: entry.fatPer100g,
  fiberPer100g: entry.fiberPer100g,
  sugarPer100g: entry.sugarPer100g,
});

export const foodProductKey = (product: FoodProduct) => (product.barcode ? `barcode:${product.barcode}` : `name:${product.name.toLowerCase()}|${product.brand.toLowerCase()}`);

export const formatNutrition = (entry: FoodLogEntry) => {
  const nutrition = [
    entry.carbohydratesPer100g === null ? null : `Carbs ${entry.carbohydratesPer100g}g`,
    entry.proteinPer100g === null ? null : `Protein ${entry.proteinPer100g}g`,
    entry.fatPer100g === null ? null : `Fat ${entry.fatPer100g}g`,
    entry.fiberPer100g === null ? null : `Fibre ${entry.fiberPer100g}g`,
    entry.sugarPer100g === null ? null : `Sugar ${entry.sugarPer100g}g`,
  ].filter((value): value is string => value !== null);
  return nutrition.length ? `Per 100 g: ${nutrition.join(' · ')}` : '';
};

