import { formatElapsedTime, formatTimePart, getElapsedTimeParts } from '../stopwatchTime';

type StopwatchReadoutProps = {
  elapsedMs: number;
  mini?: boolean;
};

const StopwatchReadout = ({ elapsedMs, mini = false }: StopwatchReadoutProps) => {
  if (mini) {
    return (
      <p className="tool-mini-readout" role="timer" aria-live="off">
        {formatElapsedTime(elapsedMs)}
      </p>
    );
  }

  const { hours, minutes, seconds, centiseconds } = getElapsedTimeParts(elapsedMs);

  return (
    <div className="inset-panel stopwatch-readout-panel">
      <p className="stopwatch-readout" role="timer" aria-live="off">
        <span>{formatTimePart(hours)}</span>
        <span className="stopwatch-separator">:</span>
        <span>{formatTimePart(minutes)}</span>
        <span className="stopwatch-separator">:</span>
        <span>{formatTimePart(seconds)}</span>
        <span className="stopwatch-centiseconds">.{formatTimePart(centiseconds)}</span>
      </p>
      <p className="stopwatch-readout-caption">Hours&nbsp;&nbsp; : &nbsp;&nbsp;Minutes&nbsp;&nbsp; : &nbsp;&nbsp;Seconds</p>
    </div>
  );
};

export default StopwatchReadout;
