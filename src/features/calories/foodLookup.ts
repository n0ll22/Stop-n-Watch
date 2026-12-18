export type FoodProduct = {
  barcode: string;
  name: string;
  brand: string;
  servingSize: string;
  servingQuantity: number | null;
  caloriesPer100g: number;
  proteinPer100g: number | null;
  carbohydratesPer100g: number | null;
  fatPer100g: number | null;
  fiberPer100g: number | null;
  sugarPer100g: number | null;
};

const asRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null
    ? value as Record<string, unknown>
    : null;

const readNonNegativeNumber = (value: unknown): number | null => {
  if (
    typeof value !== 'number' &&
    (typeof value !== 'string' || value.trim() === '')
  ) {
    return null;
  }

  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

const readText = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

const readBrand = (value: unknown): string =>
  Array.isArray(value)
    ? value
      .filter((brand): brand is string => typeof brand === 'string')
      .map((brand) => brand.trim().replace(/^[a-z]{2,3}:/i, ''))
      .filter(Boolean)
      .join(', ')
    : readText(value);

const readFoodProduct = (product: Record<string, unknown>, barcodeFallback: string): FoodProduct | null => {
  const nutriments = asRecord(product.nutriments) ?? {};
  const caloriesFromKcal = readNonNegativeNumber(nutriments['energy-kcal_100g'])
    ?? readNonNegativeNumber(nutriments['energy-kcal_value']);
  const caloriesFromKilojoules = readNonNegativeNumber(nutriments['energy-kj_100g']);
  const calories = caloriesFromKcal
    ?? (caloriesFromKilojoules === null ? null : caloriesFromKilojoules / 4.184);
  const name = readText(product.product_name) || readText(product.product_name_en);
  if (!name || calories === null) return null;

  return {
    barcode: readText(product.code) || barcodeFallback,
    name,
    brand: readBrand(product.brands),
    servingSize: readText(product.serving_size),
    servingQuantity: readNonNegativeNumber(product.serving_quantity),
    caloriesPer100g: calories,
    proteinPer100g: readNonNegativeNumber(nutriments.proteins_100g),
    carbohydratesPer100g: readNonNegativeNumber(nutriments.carbohydrates_100g),
    fatPer100g: readNonNegativeNumber(nutriments.fat_100g),
    fiberPer100g: readNonNegativeNumber(nutriments.fiber_100g),
    sugarPer100g: readNonNegativeNumber(nutriments.sugars_100g),
  };
};

export const searchFoodsByName = async (searchTerm: string): Promise<FoodProduct[]> => {
  const normalizedSearchTerm = searchTerm.trim();
  if (normalizedSearchTerm.length < 2) {
    throw new Error('Enter at least 2 characters to search for a food.');
  }

  const url = new URL('https://search.openfoodfacts.org/search');
  url.searchParams.set('q', normalizedSearchTerm);
  url.searchParams.set(
    'fields',
    'code,product_name,product_name_en,brands,serving_size,serving_quantity,nutriments',
  );
  url.searchParams.set('page_size', '15');
  url.searchParams.set('langs', 'en');

  let response: Response;
  try {
    response = await fetch(url, { headers: { Accept: 'application/json' } });
  } catch {
    throw new Error('Could not reach Open Food Facts. Check your internet connection and try again.');
  }

  if (!response.ok) {
    throw new Error(`Food search failed (HTTP ${response.status}). Try again or add the food manually.`);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error('Open Food Facts returned an unreadable response. Try again or add the food manually.');
  }

  const hits = asRecord(payload)?.hits;
  if (!Array.isArray(hits)) {
    throw new Error('Open Food Facts returned unexpected search results. Try again or add the food manually.');
  }

  return hits.flatMap((hit) => {
    const product = asRecord(hit);
    const parsedProduct = product ? readFoodProduct(product, '') : null;
    return parsedProduct ? [parsedProduct] : [];
  });
};

export const lookupFoodByBarcode = async (barcode: string): Promise<FoodProduct> => {
  const normalizedBarcode = barcode.trim().replace(/\s+/g, '');
  if (!/^\d{8,14}$/.test(normalizedBarcode)) {
    throw new Error('Enter a barcode containing 8 to 14 digits.');
  }

  const url = new URL(
    `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(normalizedBarcode)}.json`,
  );
  url.searchParams.set(
    'fields',
    'code,status,product_name,product_name_en,brands,serving_size,serving_quantity,nutriments',
  );

  let response: Response;
  try {
    response = await fetch(url, { headers: { Accept: 'application/json' } });
  } catch {
    throw new Error('Could not reach Open Food Facts. Check your internet connection and try again.');
  }

  if (response.status === 404) {
    throw new Error('No food was found for this barcode in Open Food Facts. You can add it manually instead.');
  }

  if (!response.ok) {
    throw new Error(`Food lookup failed (HTTP ${response.status}). Try again or add the food manually.`);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error('Open Food Facts returned an unreadable response. Try again or add the food manually.');
  }

  const result = asRecord(payload);
  const product = asRecord(result?.product);
  if (result?.status !== 1 || !product) {
    throw new Error('No food was found for this barcode. You can add it manually instead.');
  }

  const parsedProduct = readFoodProduct(product, normalizedBarcode);
  const name = readText(product.product_name) || readText(product.product_name_en);
  if (!name) {
    throw new Error('This barcode has no product name in Open Food Facts. You can add it manually instead.');
  }
  if (!parsedProduct) {
    throw new Error('This product has no usable calorie data. You can add it manually instead.');
  }

  return parsedProduct;
};
