import type { FoodEntryOrigin, Meal } from './foodLog';
import type { FoodProduct } from './foodLookup';

export type FormMode = 'lookup' | 'manual' | 'edit';
export type LookupSource = 'saved' | 'open-food-facts';
export type NameSearchResult = {
  product: FoodProduct;
  source: LookupSource;
  origin: FoodEntryOrigin;
};
export type FoodDraft = {
  barcode: string;
  name: string;
  brand: string;
  caloriesPer100g: string;
  proteinPer100g: string;
  carbohydratesPer100g: string;
  fatPer100g: string;
  fiberPer100g: string;
  sugarPer100g: string;
  amountGrams: string;
  meal: Meal;
  date: string;
  time: string;
};

