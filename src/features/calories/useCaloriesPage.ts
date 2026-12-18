import { useRef, useState, type FormEvent } from 'react';
import { writeFoodLog, type FoodEntryOrigin, type FoodLogEntry } from './foodLog';
import { lookupFoodByBarcode, searchFoodsByName, type FoodProduct } from './foodLookup';
import type { FoodDraft, FormMode, LookupSource, NameSearchResult } from './caloriesTypes';
import { caloriesForEntry, createEmptyDraft, foodProductKey, getDailyNutrientTotal, getLocalDate, readInitialFoodLog, savedFoodToProduct, sortFoodLog } from './caloriesUtils';

export const useCaloriesPage = () => {
  const [initialData] = useState(readInitialFoodLog);
  const [entries, setEntries] = useState<FoodLogEntry[]>(initialData.entries);
  const storageError = initialData.error;
  const [selectedDate, setSelectedDate] = useState(getLocalDate);
  const [formMode, setFormMode] = useState<FormMode>('lookup');
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<FoodDraft>(() => createEmptyDraft());
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [lookupProduct, setLookupProduct] = useState<FoodProduct | null>(null);
  const [lookupSource, setLookupSource] = useState<LookupSource | null>(null);
  const [lookupOrigin, setLookupOrigin] = useState<FoodEntryOrigin | null>(null);
  const [nameSearchTerm, setNameSearchTerm] = useState('');
  const [nameSearchResults, setNameSearchResults] = useState<NameSearchResult[]>([]);
  const [nameSearchLoading, setNameSearchLoading] = useState(false);
  const [nameSearchError, setNameSearchError] = useState('');
  const [nameSearchComplete, setNameSearchComplete] = useState(false);
  const nameSearchRequestRef = useRef(0);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<FoodLogEntry | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const dayEntries = entries.filter((entry) => entry.date === selectedDate);
  const dayTotal = dayEntries.reduce((total, entry) => total + caloriesForEntry(entry), 0);
  const dailyNutrients = {
    proteinPer100g: getDailyNutrientTotal(dayEntries, 'proteinPer100g'),
    carbohydratesPer100g: getDailyNutrientTotal(dayEntries, 'carbohydratesPer100g'),
    fatPer100g: getDailyNutrientTotal(dayEntries, 'fatPer100g'),
    fiberPer100g: getDailyNutrientTotal(dayEntries, 'fiberPer100g'),
    sugarPer100g: getDailyNutrientTotal(dayEntries, 'sugarPer100g'),
  };
  const catalogFieldsLocked = lookupOrigin === 'catalog';

  const clearNameSearch = () => {
    nameSearchRequestRef.current += 1;
    setNameSearchTerm('');
    setNameSearchResults([]);
    setNameSearchLoading(false);
    setNameSearchError('');
    setNameSearchComplete(false);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setLookupError('');
    setLookupProduct(null);
    setLookupSource(null);
    setLookupOrigin(null);
    clearNameSearch();
    setCameraOpen(false);
  };

  const openLookupForm = () => {
    setDraft(createEmptyDraft(selectedDate));
    setFormMode('lookup');
    setFormOpen(true);
    setEditingId(null);
    setLookupError('');
    setLookupProduct(null);
    setLookupSource(null);
    setLookupOrigin(null);
    clearNameSearch();
    setError('');
    setNotice('');
  };

  const openManualForm = () => {
    setDraft(createEmptyDraft(selectedDate));
    setFormMode('manual');
    setFormOpen(true);
    setEditingId(null);
    setLookupError('');
    setLookupProduct(null);
    setLookupSource(null);
    setLookupOrigin(null);
    clearNameSearch();
    setError('');
    setNotice('');
  };

  const openEditForm = (entry: FoodLogEntry) => {
    setDraft({
      barcode: entry.barcode ?? '',
      name: entry.name,
      brand: entry.brand,
      caloriesPer100g: String(entry.caloriesPer100g),
      proteinPer100g: entry.proteinPer100g === null ? '' : String(entry.proteinPer100g),
      carbohydratesPer100g: entry.carbohydratesPer100g === null ? '' : String(entry.carbohydratesPer100g),
      fatPer100g: entry.fatPer100g === null ? '' : String(entry.fatPer100g),
      fiberPer100g: entry.fiberPer100g === null ? '' : String(entry.fiberPer100g),
      sugarPer100g: entry.sugarPer100g === null ? '' : String(entry.sugarPer100g),
      amountGrams: String(entry.amountGrams),
      meal: entry.meal,
      date: entry.date,
      time: entry.time,
    });
    setFormMode('edit');
    setFormOpen(true);
    setEditingId(entry.id);
    setLookupError('');
    setLookupProduct(null);
    setLookupSource(null);
    setLookupOrigin(entry.origin);
    clearNameSearch();
    setError('');
    setNotice('');
  };

  const findFood = async (barcode = draft.barcode) => {
    setLookupError('');
    setLookupProduct(null);
    setLookupSource(null);
    setLookupOrigin(null);

    const normalizedBarcode = barcode.trim().replace(/\s+/g, '');
    const savedFood = /^\d{8,14}$/.test(normalizedBarcode) ? entries.find((entry) => entry.barcode?.replace(/\s+/g, '') === normalizedBarcode) : undefined;

    if (savedFood) {
      setLookupProduct(savedFoodToProduct(savedFood));
      setLookupSource('saved');
      setLookupOrigin(savedFood.origin);
      setDraft((current) => ({
        ...current,
        barcode: normalizedBarcode,
        name: savedFood.name,
        brand: savedFood.brand,
        caloriesPer100g: String(savedFood.caloriesPer100g),
        proteinPer100g: savedFood.proteinPer100g === null ? '' : String(savedFood.proteinPer100g),
        carbohydratesPer100g: savedFood.carbohydratesPer100g === null ? '' : String(savedFood.carbohydratesPer100g),
        fatPer100g: savedFood.fatPer100g === null ? '' : String(savedFood.fatPer100g),
        fiberPer100g: savedFood.fiberPer100g === null ? '' : String(savedFood.fiberPer100g),
        sugarPer100g: savedFood.sugarPer100g === null ? '' : String(savedFood.sugarPer100g),
        amountGrams: '100',
      }));
      return;
    }

    setLookupLoading(true);
    try {
      const product = await lookupFoodByBarcode(normalizedBarcode);
      setLookupProduct(product);
      setLookupSource('open-food-facts');
      setLookupOrigin('catalog');
      setDraft((current) => ({
        ...current,
        barcode: product.barcode,
        name: product.name,
        brand: product.brand,
        caloriesPer100g: String(product.caloriesPer100g),
        proteinPer100g: product.proteinPer100g === null ? '' : String(product.proteinPer100g),
        carbohydratesPer100g: product.carbohydratesPer100g === null ? '' : String(product.carbohydratesPer100g),
        fatPer100g: product.fatPer100g === null ? '' : String(product.fatPer100g),
        fiberPer100g: product.fiberPer100g === null ? '' : String(product.fiberPer100g),
        sugarPer100g: product.sugarPer100g === null ? '' : String(product.sugarPer100g),
        amountGrams: String(product.servingQuantity && product.servingQuantity > 0 ? product.servingQuantity : 100),
      }));
    } catch (lookupFailure) {
      setLookupError(lookupFailure instanceof Error ? lookupFailure.message : 'Food lookup failed.');
      setLookupSource(null);
      setLookupOrigin(null);
    } finally {
      setLookupLoading(false);
    }
  };

  const searchByName = async () => {
    const searchTerm = nameSearchTerm.trim();
    setNameSearchError('');
    setLookupError('');
    setLookupProduct(null);
    setLookupSource(null);
    setLookupOrigin(null);

    if (searchTerm.length < 2) {
      setNameSearchResults([]);
      setNameSearchComplete(true);
      setNameSearchError('Enter at least 2 characters to search for a food.');
      return;
    }

    const normalizedTerm = searchTerm.toLowerCase();
    const savedResults: NameSearchResult[] = [];
    const seenProducts = new Set<string>();
    for (const entry of entries) {
      const searchableText = `${entry.name} ${entry.brand}`.toLowerCase();
      if (!searchableText.includes(normalizedTerm)) continue;

      const product = savedFoodToProduct(entry);
      const key = foodProductKey(product);
      if (seenProducts.has(key)) continue;
      seenProducts.add(key);
      savedResults.push({ product, source: 'saved', origin: entry.origin });
      if (savedResults.length === 8) break;
    }

    setNameSearchResults(savedResults);
    setNameSearchComplete(false);
    setNameSearchLoading(true);
    const requestId = ++nameSearchRequestRef.current;

    try {
      const products = await searchFoodsByName(searchTerm);
      if (requestId !== nameSearchRequestRef.current) return;

      const externalResults = products.flatMap((product) => {
        const key = foodProductKey(product);
        if (seenProducts.has(key)) return [];
        seenProducts.add(key);
        return [{ product, source: 'open-food-facts' as const, origin: 'catalog' as const }];
      });
      setNameSearchResults([...savedResults, ...externalResults]);
    } catch (searchFailure) {
      if (requestId !== nameSearchRequestRef.current) return;
      setNameSearchError(searchFailure instanceof Error ? searchFailure.message : 'Food search failed. Try again or add the food manually.');
      setNameSearchResults(savedResults);
    } finally {
      if (requestId === nameSearchRequestRef.current) {
        setNameSearchLoading(false);
        setNameSearchComplete(true);
      }
    }
  };

  const selectNameSearchResult = ({ product, source, origin }: NameSearchResult) => {
    nameSearchRequestRef.current += 1;
    setNameSearchLoading(false);
    setDraft((current) => ({
      ...current,
      barcode: product.barcode,
      name: product.name,
      brand: product.brand,
      caloriesPer100g: String(product.caloriesPer100g),
      proteinPer100g: product.proteinPer100g === null ? '' : String(product.proteinPer100g),
      carbohydratesPer100g: product.carbohydratesPer100g === null ? '' : String(product.carbohydratesPer100g),
      fatPer100g: product.fatPer100g === null ? '' : String(product.fatPer100g),
      fiberPer100g: product.fiberPer100g === null ? '' : String(product.fiberPer100g),
      sugarPer100g: product.sugarPer100g === null ? '' : String(product.sugarPer100g),
      amountGrams: String(product.servingQuantity && product.servingQuantity > 0 ? product.servingQuantity : 100),
    }));
    setLookupProduct(product);
    setLookupSource(source);
    setLookupOrigin(origin);
    setNameSearchResults([]);
    setNameSearchComplete(false);
    setNameSearchError('');
  };

  const handleBarcodeDetected = (barcode: string) => {
    setDraft((current) => ({ ...current, barcode }));
    setCameraOpen(false);
    void findFood(barcode);
  };

  const saveFood = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice('');

    const name = draft.name.trim();
    const barcode = draft.barcode.trim().replace(/\s+/g, '');
    const caloriesPer100g = Number(draft.caloriesPer100g);
    const amountGrams = Number(draft.amountGrams);
    const parseOptional = (value: string) => (value.trim() === '' ? null : Number(value));
    const proteinPer100g = parseOptional(draft.proteinPer100g);
    const carbohydratesPer100g = parseOptional(draft.carbohydratesPer100g);
    const fatPer100g = parseOptional(draft.fatPer100g);
    const fiberPer100g = parseOptional(draft.fiberPer100g);
    const sugarPer100g = parseOptional(draft.sugarPer100g);
    const optionalValues = [proteinPer100g, carbohydratesPer100g, fatPer100g, fiberPer100g, sugarPer100g];

    if (!name) {
      setError('Enter a food name.');
      return;
    }
    if (barcode && !/^\d{8,14}$/.test(barcode)) {
      setError('Enter a barcode containing 8 to 14 digits, or leave it blank.');
      return;
    }
    if (!Number.isFinite(caloriesPer100g) || caloriesPer100g < 0) {
      setError('Enter a valid calorie value per 100 g.');
      return;
    }
    if (!Number.isFinite(amountGrams) || amountGrams <= 0) {
      setError('Enter an amount greater than 0 g.');
      return;
    }
    if (optionalValues.some((value) => value !== null && (!Number.isFinite(value) || value < 0))) {
      setError('Nutrition values must be zero or greater.');
      return;
    }
    if (!draft.date || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(draft.time)) {
      setError('Enter a valid date and time for this food entry.');
      return;
    }

    const existingEntry = editingId ? entries.find((item) => item.id === editingId) : undefined;
    const lockedEntry = existingEntry?.origin === 'catalog' ? existingEntry : undefined;
    const entry: FoodLogEntry = {
      id: editingId ?? crypto.randomUUID(),
      origin: existingEntry?.origin ?? (formMode === 'manual' ? 'manual' : (lookupOrigin ?? 'catalog')),
      barcode: lockedEntry ? lockedEntry.barcode : barcode || null,
      name: lockedEntry ? lockedEntry.name : name,
      brand: lockedEntry ? lockedEntry.brand : draft.brand.trim(),
      caloriesPer100g: lockedEntry ? lockedEntry.caloriesPer100g : caloriesPer100g,
      proteinPer100g: lockedEntry ? lockedEntry.proteinPer100g : proteinPer100g,
      carbohydratesPer100g: lockedEntry ? lockedEntry.carbohydratesPer100g : carbohydratesPer100g,
      fatPer100g: lockedEntry ? lockedEntry.fatPer100g : fatPer100g,
      fiberPer100g: lockedEntry ? lockedEntry.fiberPer100g : fiberPer100g,
      sugarPer100g: lockedEntry ? lockedEntry.sugarPer100g : sugarPer100g,
      amountGrams,
      meal: lockedEntry ? lockedEntry.meal : draft.meal,
      date: draft.date,
      time: draft.time,
    };
    const nextEntries = sortFoodLog([...entries.filter((item) => item.id !== entry.id), entry]);

    try {
      await writeFoodLog(nextEntries);
      setEntries(nextEntries);
      closeForm();
      setNotice(editingId ? 'Food entry updated.' : 'Food added to your log.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'The food entry could not be saved.');
    }
  };

  const requestDelete = (entry: FoodLogEntry) => {
    setPendingDelete(entry);
    setError('');
    setNotice('');
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const nextEntries = entries.filter((entry) => entry.id !== pendingDelete.id);
    try {
      await writeFoodLog(nextEntries);
      setEntries(nextEntries);
      setPendingDelete(null);
      setNotice('Food entry deleted.');
      setError('');
    } catch (deleteError) {
      setPendingDelete(null);
      setError(deleteError instanceof Error ? deleteError.message : 'The food entry could not be deleted.');
    }
  };

  return {
    selectedDate,
    setSelectedDate,
    formMode,
    formOpen,
    draft,
    setDraft,
    lookupLoading,
    lookupError,
    lookupProduct,
    lookupSource,
    nameSearchTerm,
    setNameSearchTerm,
    nameSearchResults,
    nameSearchLoading,
    nameSearchError,
    nameSearchComplete,
    cameraOpen,
    setCameraOpen,
    editingId,
    pendingDelete,
    setPendingDelete,
    error,
    notice,
    storageError,
    dayEntries,
    dayTotal,
    dailyNutrients,
    catalogFieldsLocked,
    closeForm,
    openLookupForm,
    openManualForm,
    openEditForm,
    findFood,
    searchByName,
    selectNameSearchResult,
    handleBarcodeDetected,
    saveFood,
    requestDelete,
    confirmDelete,
  };
};

export type CaloriesPageState = ReturnType<typeof useCaloriesPage>;
