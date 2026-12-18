import { FiFlag, FiPause, FiPlay, FiRotateCcw } from 'react-icons/fi';
import type { StopwatchStatus } from '../stopwatchTypes';

type StopwatchControlsProps = {
  elapsedMs: number;
  status: StopwatchStatus;
  compact?: boolean;
  onStart: () => void;
  onPause: () => void;
  onRecordLap: () => void;
  onReset: () => void;
};

const StopwatchControls = ({
  elapsedMs,
  status,
  compact = false,
  onStart,
  onPause,
  onRecordLap,
  onReset,
}: StopwatchControlsProps) => {
  if (compact) {
    return (
      <div className="tool-mini-controls" aria-label="Stopwatch mini controls">
        {status === 'running' ? (
          <button className="tool-mini-control" type="button" aria-label="Pause stopwatch" title="Pause stopwatch" onClick={onPause}>
            <FiPause aria-hidden="true" />
          </button>
        ) : (
          <button className="tool-mini-control" type="button" aria-label="Start stopwatch" title="Start stopwatch" onClick={onStart}>
            <FiPlay aria-hidden="true" />
          </button>
        )}
        <button
          className="tool-mini-control"
          type="button"
          aria-label="Record lap"
          title="Record lap"
          onClick={onRecordLap}
          disabled={status !== 'running'}
        >
          <FiFlag aria-hidden="true" />
        </button>
        <button className="tool-mini-control" type="button" aria-label="Reset stopwatch" title="Reset stopwatch" onClick={onReset}>
          <FiRotateCcw aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="action-row stopwatch-controls" aria-label="Stopwatch controls">
      <button
        type="button"
        className="button button--primary stopwatch-button"
        onClick={onStart}
        disabled={status === 'running'}
      >
        <FiPlay aria-hidden="true" />
        <span>{status === 'paused' ? 'Resume' : 'Start'}</span>
      </button>
      <button
        type="button"
        className="button stopwatch-button"
        onClick={onPause}
        disabled={status !== 'running'}
      >
        <FiPause aria-hidden="true" />
        <span>Pause</span>
      </button>
      <button
        type="button"
        className="button stopwatch-button"
        onClick={onRecordLap}
        disabled={status !== 'running'}
      >
        <FiFlag aria-hidden="true" />
        <span>Lap</span>
      </button>
      <button
        type="button"
        className="button stopwatch-button"
        onClick={onReset}
        disabled={status === 'idle' && elapsedMs === 0}
      >
        <FiRotateCcw aria-hidden="true" />
        <span>Reset</span>
      </button>
    </div>
  );
};

export default StopwatchControls;
