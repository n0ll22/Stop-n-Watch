export const DATA_STORE_KEYS = [
  'blood-pressure-readings',
  'calorie-food-log',
  'calendar-events',
  'calendar-tags',
  'scheduled-alarms',
  'theme',
  'navbar-reveal-mode',
] as const;

export type DataStoreKey = (typeof DATA_STORE_KEYS)[number];

const JSON_STORAGE_KEYS = new Set<DataStoreKey>([
  'blood-pressure-readings',
  'calorie-food-log',
  'calendar-events',
  'calendar-tags',
  'scheduled-alarms',
]);

let values: Record<string, unknown> = {};
let initialized = false;
let initialization: Promise<void> | null = null;

const parseResponse = async (response: Response) => {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error('The local SQLite service returned an unreadable response.');
  }

  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new Error('The local SQLite service returned an unexpected response.');
  }

  const result = payload as Record<string, unknown>;
  if (!response.ok) {
    throw new Error(
      typeof result.error === 'string'
        ? result.error
        : 'The local SQLite service could not complete the request.',
    );
  }
  return result;
};

const request = async (input: RequestInfo | URL, init?: RequestInit) => {
  let response: Response;
  try {
    response = await fetch(input, init);
  } catch {
    throw new Error('The local SQLite service is unavailable. Start it with “npm run dev:api”.');
  }
  return parseResponse(response);
};

const readLegacyData = () => {
  const legacyData: Record<string, unknown> = {};
  const importedKeys: DataStoreKey[] = [];

  for (const key of DATA_STORE_KEYS) {
    const storedValue = window.localStorage.getItem(key);
    if (storedValue === null) continue;

    try {
      legacyData[key] = JSON_STORAGE_KEYS.has(key) ? JSON.parse(storedValue) : storedValue;
    } catch {
      throw new Error(`The old “${key}” data is invalid. It was left in the browser and was not imported.`);
    }
    importedKeys.push(key);
  }

  return { legacyData, importedKeys };
};

const initialize = async () => {
  const { legacyData, importedKeys } = readLegacyData();
  const result = await request('/api/data/migrate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ source: window.location.origin, data: legacyData }),
  });

  if (typeof result.values !== 'object' || result.values === null || Array.isArray(result.values)) {
    throw new Error('The local SQLite service did not return the saved data.');
  }

  values = result.values as Record<string, unknown>;
  initialized = true;
  for (const key of importedKeys) window.localStorage.removeItem(key);
};

export const initializeDataStore = async () => {
  if (initialized) return;
  if (!initialization) {
    initialization = initialize().catch((error: unknown) => {
      initialization = null;
      throw error;
    });
  }
  await initialization;
};

export const readStoredData = <T>(key: DataStoreKey, fallback: T): T => {
  if (!initialized) throw new Error('The SQLite data store has not been initialized.');
  return (values[key] === undefined ? fallback : values[key]) as T;
};

export const writeStoredData = async <T>(key: DataStoreKey, value: T) => {
  if (!initialized) throw new Error('The SQLite data store has not been initialized.');
  await request(`/api/data/${encodeURIComponent(key)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ value }),
  });
  values[key] = value;
};

export const refreshStoredData = async <T>(key: DataStoreKey, fallback: T): Promise<T> => {
  if (!initialized) throw new Error('The SQLite data store has not been initialized.');
  const result = await request(`/api/data/${encodeURIComponent(key)}`);
  const value = result.value === null || result.value === undefined ? fallback : result.value;
  values[key] = value;
  return value as T;
};
