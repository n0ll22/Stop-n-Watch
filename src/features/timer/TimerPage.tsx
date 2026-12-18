import React, { useEffect, useState } from 'react';
import { FiPause, FiPlay, FiSquare } from 'react-icons/fi';
import './TimerPage.css';
import PageHeader from '../../shared/components/PageHeader/PageHeader';
import ToolMiniCard from '../../shared/components/ToolMiniCard/ToolMiniCard';
import { setHours, setMinutes, setSeconds } from '../../shared/utils/SetTime';
import Ringtone from '../../shared/components/Ringtone/Ringtone';
import TimeControls from './components/TimeControls';
import Progressbar from './components/Progressbar';
import AlertPopup from '../../shared/components/AlertPopup/AlertPopup';

const formatTimePart = (value: number) => String(value).padStart(2, '0');
export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';

type TimerPageProps = {
  mini?: boolean;
};

const TimerPage: React.FC<TimerPageProps> = ({ mini = false }) => {
  const [timer, setTimer] = useState(0);
  const [total, setTotal] = useState(0);
  const [audioState, setAudioState] = useState<'play' | 'stop'>('stop');
  const [timerStatus, setTimerStatus] = useState<TimerStatus>('idle');

  const time = {
    hours: Math.floor(timer / 3600),
    minutes: Math.floor((timer % 3600) / 60),
    seconds: timer % 60,
  };
  const statusLabel: Record<TimerStatus, string> = {
    idle: 'Ready',
    running: 'Running',
    paused: 'Paused',
    completed: 'Complete',
  };
  const showMiniDisplay = mini && timer > 0 && timerStatus !== 'completed';

  useEffect(() => {
    if (timerStatus !== 'running') return;

    const intervalId = window.setInterval(() => {
      setTimer((current) => Math.max(current - 1, 0));
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [timerStatus]);

  useEffect(() => {
    if (timerStatus !== 'running' || timer !== 0) return;

    setTimerStatus('completed');
    setAudioState('play');
    setTotal(0);
  }, [timer, timerStatus]);

  const handleTimer = (operation: 'start' | 'pause' | 'stop') => {
    switch (operation) {
      case 'start': {
        if (timer <= 0 || timerStatus === 'running') return;

        if (timerStatus !== 'paused') {
          setTotal(timer);
        }

        setTimerStatus('running');
        break;
      }
      case 'pause': {
        if (timerStatus !== 'running') return;
        setTimerStatus('paused');
        break;
      }
      case 'stop': {
        setTimerStatus('idle');
        setAudioState('stop');
        setTimer(0);
        break;
      }
    }
  };

  const handleSetSeconds = (e: string) => {
    setSeconds(e, setTimer);
  };

  const handleSetMinutes = (e: string) => {
    setMinutes(e, setTimer);
  };

  const handleSetHours = (e: string) => {
    setHours(e, setTimer);
  };

  const handlePopupDismiss = () => {
    setTimerStatus('idle');
    setAudioState('stop');
  };

  return (
    <>
    <div className={`page-shell timer-page-shell${mini ? ' timer-page-shell--mini' : ''}`}>
      <section className={`surface-card page-card timer-page-card${mini ? ' timer-page-card--mini' : ''}`} aria-labelledby="timer-page-title">
        <PageHeader
          eyebrow="Make time for what matters"
          title="Timer"
          titleId="timer-page-title"
          status={{ value: timerStatus, label: statusLabel[timerStatus] }}
        />

        {showMiniDisplay && (
          <ToolMiniCard
            title="Timer"
            status={timerStatus}
            statusLabel={statusLabel[timerStatus]}
            href="/timer"
            ariaLabel="Timer mini display"
            className="timer-mini-card"
          >
            <p className="tool-mini-readout" role="timer" aria-live="off">
              {formatTimePart(time.hours)}:{formatTimePart(time.minutes)}:{formatTimePart(time.seconds)}
            </p>
            <div className="tool-mini-controls" aria-label="Timer mini controls">
              {timerStatus === 'running' ? (
                <button className="tool-mini-control" type="button" aria-label="Pause timer" title="Pause timer" onClick={() => handleTimer('pause')}>
                  <FiPause aria-hidden="true" />
                </button>
              ) : (
                <button className="tool-mini-control" type="button" aria-label="Start timer" title="Start timer" onClick={() => handleTimer('start')}>
                  <FiPlay aria-hidden="true" />
                </button>
              )}
              <button className="tool-mini-control" type="button" aria-label="Stop timer" title="Stop timer" onClick={() => handleTimer('stop')}>
                <FiSquare aria-hidden="true" />
              </button>
            </div>
          </ToolMiniCard>
        )}

        <div className="timer-container">
          {timerStatus === 'running' ? (
            <p className="inset-panel timer-readout" role="timer" aria-live="off">
              {formatTimePart(time.hours)}:{formatTimePart(time.minutes)}:{formatTimePart(time.seconds)}
            </p>
          ) : (
            <div className="inset-panel timer-editor-container" aria-label="Set timer duration">
              <label className="timer-time-field">
                <input
                  aria-label="Hours"
                  inputMode="numeric"
                  min={0}
                  max={99}
                  type="number"
                  placeholder="00"
                  onChange={(e) => handleSetHours(e.target.value)}
                  value={formatTimePart(time.hours)}
                />
                <span>Hours</span>
              </label>
              <span className="timer-time-separator" aria-hidden="true">:</span>
              <label className="timer-time-field">
                <input
                  aria-label="Minutes"
                  inputMode="numeric"
                  min={0}
                  max={59}
                  type="number"
                  placeholder="00"
                  onChange={(e) => handleSetMinutes(e.target.value)}
                  value={formatTimePart(time.minutes)}
                />
                <span>Minutes</span>
              </label>
              <span className="timer-time-separator" aria-hidden="true">:</span>
              <label className="timer-time-field">
                <input
                  aria-label="Seconds"
                  inputMode="numeric"
                  min={0}
                  max={59}
                  type="number"
                  placeholder="00"
                  onChange={(e) => handleSetSeconds(e.target.value)}
                  value={formatTimePart(time.seconds)}
                />
                <span>Seconds</span>
              </label>
            </div>
          )}
        </div>

        {timerStatus === 'paused' && <p className="timer-paused-hint">Paused. Your progress is saved.</p>}

        <TimeControls handleTimer={handleTimer} />

        <div className="timer-progress-section">
          <div className="timer-progress-label">
            <span>Progress</span>
            <span>{timerStatus === 'paused' ? 'Paused' : timerStatus === 'running' ? 'Counting down' : 'Ready when you are'}</span>
          </div>
          <Progressbar total={total} current={timer} />
        </div>

        <section className="section-divider timer-sound-section" aria-label="Timer sound settings">
          <div className="timer-sound-copy">
            <h2>Alarm sound</h2>
            <p>Choose a tone for when time is up.</p>
          </div>
          <Ringtone audioState={audioState} />
        </section>
      </section>
    </div>
    {timerStatus === 'completed' && <AlertPopup onDismiss={handlePopupDismiss} />}
    </>
  );
};

export default TimerPage;
