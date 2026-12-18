import { validateTime } from './ValidateTime';

export const setSeconds = (v: string, setTimer: React.Dispatch<React.SetStateAction<Date>>) => {
  const seconds = validateTime(v, 0, 59, 's')?.value;

  if (seconds === null || seconds === undefined) return;

  setTimer((prev) => {
    const newDate = new Date(prev);
    newDate.setSeconds(seconds);
    return newDate;
  });
};

export const setMinutes = (v: string, setTimer: React.Dispatch<React.SetStateAction<Date>>) => {
  const minutes = validateTime(v, 0, 59, 'm')?.value;
  if (minutes === null || minutes === undefined) return;

  setTimer((prev) => {
    const newDate = new Date(prev);
    newDate.setMinutes(minutes);
    return newDate;
  });
};

export const setHours = (v: string, setTimer: React.Dispatch<React.SetStateAction<Date>>) => {
  const hours = validateTime(v, 0, 99, 'h')?.value;
  if (hours === null || hours === undefined) return;

  setTimer((prev) => {
    const newDate = new Date(prev);
    newDate.setHours(hours);
    return newDate;
  });
};
