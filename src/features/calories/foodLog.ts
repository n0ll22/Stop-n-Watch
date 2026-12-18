import { readStoredData, writeStoredData } from '../../shared/data/dataStore';

export const CALORIE_LOG_STORAGE_KEY = 'calorie-food-log';

export const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'] as const;
export type Meal = (typeof MEALS)[number];
export const FOOD_ENTRY_ORIGINS = ['manual', 'catalog'] as const;
export type FoodEntryOrigin = (typeof FOOD_ENTRY_ORIGINS)[number];

export type FoodLogEntry = {
  id: string;
  origin: FoodEntryOrigin;
  barcode: string | null;
  name: string;
  brand: string;
  caloriesPer100g: number;
  proteinPer100g: number | null;
  carbohydratesPer100g: number | null;
  fatPer100g: number | null;
  fiberPer100g: number | null;
  sugarPer100g: number | null;
  amountGrams: number;
  meal: Meal;
  date: string;
  time: string;
};

type StoredFoodLogEntry = Omit<FoodLogEntry, 'origin' | 'fiberPer100g' | 'sugarPer100g'> & {
  origin?: FoodEntryOrigin;
  fiberPer100g?: number | null;
  sugarPer100g?: number | null;
};

const isNonNegativeNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

const isOptionalNumber = (value: unknown): value is number | null =>
  value === null || isNonNegativeNumber(value);

const isFoodLogEntry = (value: unknown): value is StoredFoodLogEntry => {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Record<string, unknown>;

  return (
    typeof entry.id === 'string' &&
    (entry.origin === undefined || FOOD_ENTRY_ORIGINS.includes(entry.origin as FoodEntryOrigin)) &&
    (entry.barcode === null || typeof entry.barcode === 'string') &&
    typeof entry.name === 'string' &&
    entry.name.trim().length > 0 &&
    typeof entry.brand === 'string' &&
    isNonNegativeNumber(entry.caloriesPer100g) &&
    isOptionalNumber(entry.proteinPer100g) &&
    isOptionalNumber(entry.carbohydratesPer100g) &&
    isOptionalNumber(entry.fatPer100g) &&
    (entry.fiberPer100g === undefined || isOptionalNumber(entry.fiberPer100g)) &&
    (entry.sugarPer100g === undefined || isOptionalNumber(entry.sugarPer100g)) &&
    typeof entry.amountGrams === 'number' &&
    Number.isFinite(entry.amountGrams) &&
    entry.amountGrams > 0 &&
    typeof entry.meal === 'string' &&
    MEALS.includes(entry.meal as Meal) &&
    typeof entry.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(entry.date) &&
    typeof entry.time === 'string' &&
    /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(entry.time)
  );
};

export const readFoodLog = (): FoodLogEntry[] => {
  const parsedEntries = readStoredData<unknown[]>(CALORIE_LOG_STORAGE_KEY, []);

  if (!Array.isArray(parsedEntries) || !parsedEntries.every(isFoodLogEntry)) {
    throw new Error('Saved food entries have an unexpected format.');
  }

  return parsedEntries.map((entry) => ({
    ...entry,
    origin: entry.origin ?? (entry.barcode ? 'catalog' : 'manual'),
    fiberPer100g: entry.fiberPer100g ?? null,
    sugarPer100g: entry.sugarPer100g ?? null,
  }));
};

export const writeFoodLog = (entries: FoodLogEntry[]) =>
  writeStoredData(CALORIE_LOG_STORAGE_KEY, entries);
