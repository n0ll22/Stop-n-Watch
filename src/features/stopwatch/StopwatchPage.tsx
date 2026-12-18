import { useEffect, useRef, useState } from 'react';
import PageHeader from '../../shared/components/PageHeader/PageHeader';
import './StopwatchPage.css';
import StopwatchControls from './components/StopwatchControls';
import StopwatchLaps from './components/StopwatchLaps';
import StopwatchMiniCard from './components/StopwatchMiniCard';
import StopwatchReadout from './components/StopwatchReadout';
import type { StopwatchLap, StopwatchStatus } from './stopwatchTypes';

type StopwatchPageProps = {
  mini?: boolean;
};

const StopwatchPage = ({ mini = false }: StopwatchPageProps) => {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [status, setStatus] = useState<StopwatchStatus>('idle');
  const [laps, setLaps] = useState<StopwatchLap[]>([]);
  const elapsedBeforeStartRef = useRef(0);
  const startedAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (status !== 'running') return;

    const intervalId = window.setInterval(() => {
      if (startedAtRef.current === null) return;

      setElapsedMs(elapsedBeforeStartRef.current + performance.now() - startedAtRef.current);
    }, 10);

    return () => window.clearInterval(intervalId);
  }, [status]);

  const start = () => {
    if (status === 'running') return;

    startedAtRef.current = performance.now();
    setStatus('running');
  };

  const getCurrentElapsed = () => {
    if (startedAtRef.current === null) return elapsedBeforeStartRef.current;

    return elapsedBeforeStartRef.current + performance.now() - startedAtRef.current;
  };

  const pause = () => {
    if (status !== 'running' || startedAtRef.current === null) return;

    const elapsed = getCurrentElapsed();
    elapsedBeforeStartRef.current = elapsed;
    startedAtRef.current = null;
    setElapsedMs(elapsed);
    setStatus('paused');
  };

  const recordLap = () => {
    if (status !== 'running') return;

    const totalMs = getCurrentElapsed();
    setLaps((previousLaps) => {
      const previousLap = previousLaps[previousLaps.length - 1];

      return [
        ...previousLaps,
        {
          round: previousLaps.length + 1,
          splitMs: totalMs - (previousLap?.totalMs ?? 0),
          totalMs,
        },
      ];
    });
  };

  const reset = () => {
    startedAtRef.current = null;
    elapsedBeforeStartRef.current = 0;
    setElapsedMs(0);
    setLaps([]);
    setStatus('idle');
  };

  const statusLabel = status === 'running' ? 'Running' : status === 'paused' ? 'Paused' : 'Ready';

  if (mini) {
    if (status === 'idle' && elapsedMs === 0) return null;

    return (
      <StopwatchMiniCard
        elapsedMs={elapsedMs}
        status={status}
        statusLabel={statusLabel}
        onStart={start}
        onPause={pause}
        onRecordLap={recordLap}
        onReset={reset}
      />
    );
  }

  return (
    <main className="page-shell">
      <section className="surface-card page-card" aria-labelledby="stopwatch-title">
        <PageHeader
          eyebrow="Time tracking"
          title="Stopwatch"
          titleId="stopwatch-title"
          status={{ value: status, label: statusLabel }}
        />

        <StopwatchReadout elapsedMs={elapsedMs} />

        <StopwatchControls
          elapsedMs={elapsedMs}
          status={status}
          onStart={start}
          onPause={pause}
          onRecordLap={recordLap}
          onReset={reset}
        />

        <StopwatchLaps laps={laps} />

        <footer className="section-divider stopwatch-footer">
          <span className="stopwatch-footer-dot" aria-hidden="true" />
          <span>Measured to 1/100 of a second</span>
        </footer>
      </section>
    </main>
  );
};

export default StopwatchPage;
