import { readStoredData, writeStoredData } from '../../shared/data/dataStore';

export type BloodPressureReading = {
  id: string;
  systolic: number;
  diastolic: number;
  pulse: number | null;
  date: string;
  time: string;
};

export const BLOOD_PRESSURE_STORAGE_KEY = 'blood-pressure-readings';

const isBloodPressureReading = (value: unknown): value is BloodPressureReading => {
  if (typeof value !== 'object' || value === null) return false;
  const reading = value as Record<string, unknown>;

  return (
    typeof reading.id === 'string' &&
    typeof reading.systolic === 'number' &&
    Number.isInteger(reading.systolic) &&
    typeof reading.diastolic === 'number' &&
    Number.isInteger(reading.diastolic) &&
    (reading.pulse === null || (typeof reading.pulse === 'number' && Number.isInteger(reading.pulse))) &&
    typeof reading.date === 'string' &&
    typeof reading.time === 'string'
  );
};

export const readBloodPressureReadings = (): BloodPressureReading[] => {
  const parsedReadings = readStoredData<unknown[]>(BLOOD_PRESSURE_STORAGE_KEY, []);

  if (!Array.isArray(parsedReadings) || !parsedReadings.every(isBloodPressureReading)) {
    throw new Error('Saved blood pressure readings have an unexpected format.');
  }

  return parsedReadings;
};

export const saveBloodPressureReadings = (readings: BloodPressureReading[]) =>
  writeStoredData(BLOOD_PRESSURE_STORAGE_KEY, readings);
