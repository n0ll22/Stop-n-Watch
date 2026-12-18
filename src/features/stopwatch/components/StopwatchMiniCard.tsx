import ToolMiniCard from '../../../shared/components/ToolMiniCard/ToolMiniCard';
import StopwatchControls from './StopwatchControls';
import StopwatchReadout from './StopwatchReadout';
import type { StopwatchStatus } from '../stopwatchTypes';

type StopwatchMiniCardProps = {
  elapsedMs: number;
  status: StopwatchStatus;
  statusLabel: string;
  onStart: () => void;
  onPause: () => void;
  onRecordLap: () => void;
  onReset: () => void;
};

const StopwatchMiniCard = ({
  elapsedMs,
  status,
  statusLabel,
  onStart,
  onPause,
  onRecordLap,
  onReset,
}: StopwatchMiniCardProps) => (
  <ToolMiniCard
    title="Stopwatch"
    status={status}
    statusLabel={statusLabel}
    href="/stopwatch"
    ariaLabel="Stopwatch mini display"
    className="stopwatch-mini-card"
  >
    <StopwatchReadout elapsedMs={elapsedMs} mini />
    <StopwatchControls
      elapsedMs={elapsedMs}
      status={status}
      compact
      onStart={onStart}
      onPause={onPause}
      onRecordLap={onRecordLap}
      onReset={onReset}
    />
  </ToolMiniCard>
);

export default StopwatchMiniCard;
