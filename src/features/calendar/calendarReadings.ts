export type BloodSugarReading = {
  id: string;
  glucose: string;
  state: string;
  date: string;
  time: string;
  weekday: string;
};

const isBloodSugarReading = (value: unknown): value is BloodSugarReading => {
  if (typeof value !== 'object' || value === null) return false;
  const reading = value as Record<string, unknown>;

  return (
    typeof reading.id === 'string' &&
    typeof reading.glucose === 'string' &&
    typeof reading.state === 'string' &&
    typeof reading.date === 'string' &&
    typeof reading.time === 'string' &&
    typeof reading.weekday === 'string'
  );
};

export const fetchBloodSugarReadings = async (): Promise<BloodSugarReading[]> => {
  const response = await fetch('/api/readings');
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error('The local data service returned an unreadable response.');
  }

  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new Error('The local data service returned an unexpected response.');
  }
  const result = payload as Record<string, unknown>;

  if (!response.ok) {
    throw new Error(
      typeof result.error === 'string' ? result.error : 'The blood sugar readings could not be loaded.',
    );
  }
  if (!Array.isArray(result.records) || !result.records.every(isBloodSugarReading)) {
    throw new Error('The local data service returned invalid blood sugar readings.');
  }

  return result.records;
};
