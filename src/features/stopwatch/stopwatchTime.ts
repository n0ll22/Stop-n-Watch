const formatTimePart = (value: number) => String(value).padStart(2, '0');

export const getElapsedTimeParts = (elapsedMs: number) => {
  const totalCentiseconds = Math.floor(elapsedMs / 10);
  const totalSeconds = Math.floor(totalCentiseconds / 100);

  return {
    hours: Math.floor(totalSeconds / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    centiseconds: totalCentiseconds % 100,
  };
};

export const formatElapsedTime = (elapsedMs: number) => {
  const { hours, minutes, seconds, centiseconds } = getElapsedTimeParts(elapsedMs);
  return `${formatTimePart(hours)}:${formatTimePart(minutes)}:${formatTimePart(seconds)}.${formatTimePart(centiseconds)}`;
};

export { formatTimePart };
