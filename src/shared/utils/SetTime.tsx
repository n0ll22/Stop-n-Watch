import { validateTime } from './ValidateTime';

export const setSeconds = (v: string, setTimer: React.Dispatch<React.SetStateAction<number>>) => {
  const seconds = validateTime(v, 0, 59, 's')?.value;

  if (seconds === null || seconds === undefined) return;

  setTimer((prev) => Math.floor(prev / 60) * 60 + seconds);
};

export const setMinutes = (v: string, setTimer: React.Dispatch<React.SetStateAction<number>>) => {
  const minutes = validateTime(v, 0, 59, 'm')?.value;
  if (minutes === null || minutes === undefined) return;

  setTimer((prev) => Math.floor(prev / 3600) * 3600 + minutes * 60 + (prev % 60));
};

export const setHours = (v: string, setTimer: React.Dispatch<React.SetStateAction<number>>) => {
  const hours = validateTime(v, 0, 99, 'h')?.value;
  if (hours === null || hours === undefined) return;

  setTimer((prev) => hours * 3600 + (prev % 3600));
};
