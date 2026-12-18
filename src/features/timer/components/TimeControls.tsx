import React from 'react';
import { FiPause, FiPlay, FiSquare } from 'react-icons/fi';

type TimeControlProps = {
  handleTimer: (s: 'start' | 'pause' | 'stop') => void;
};

const TimeControls: React.FC<TimeControlProps> = ({ handleTimer }) => {
  return (
    <div className="action-row timer-controls-container">
      <button className="icon-button icon-button--primary" type="button" aria-label="Start timer" title="Start timer" onClick={() => handleTimer('start')}>
        <FiPlay />
      </button>
      <button className="icon-button" type="button" aria-label="Pause timer" title="Pause timer" onClick={() => handleTimer('pause')}>
        <FiPause />
      </button>
      <button className="icon-button icon-button--danger" type="button" aria-label="Stop timer" title="Stop timer" onClick={() => handleTimer('stop')}>
        <FiSquare />
      </button>
    </div>
  );
};

export default TimeControls;
