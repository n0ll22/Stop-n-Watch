import React, { useEffect, useRef, useState } from 'react';
import Ringtones from '../../data/ringtones.json';
import './Ringtone.css';
import { FiPauseCircle, FiPlayCircle } from 'react-icons/fi';

type RingtoneProps = {
  audioState: 'play' | 'stop';
  value?: string;
  onChange?: (value: string) => void;
};

const Ringtone: React.FC<RingtoneProps> = ({ audioState, value, onChange }) => {
  const [internalRingtone, setInternalRingtone] = useState(Ringtones.ringtones.Departure);
  const ringtone = value ?? internalRingtone;
  const [audioOverride, setAudioOverride] = useState<{
    audioState: 'play' | 'stop';
    value: boolean;
  } | null>(null);
  const audioTest = audioOverride?.audioState === audioState ? audioOverride.value : audioState === 'play';

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioRef.current = new Audio(ringtone);

    if (audioTest) {
      void audioRef.current.play();
    }

    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, [ringtone, audioTest]);

  const handleAudioTest = () => {
    if (audioTest) {
      audioRef.current?.pause();
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
      }
      setAudioOverride({ audioState, value: false });
      return;
    }

    setAudioOverride({ audioState, value: true });
  };

  const handleRingtoneChange = (nextRingtone: string) => {
    if (value === undefined) setInternalRingtone(nextRingtone);
    onChange?.(nextRingtone);
  };

  return (
    <div className="ringtone-container">
      <select className="field-control ringtone-select" aria-label="Select ringtone" value={ringtone} onChange={(e) => handleRingtoneChange(e.currentTarget.value)}>
        {Object.entries(Ringtones.ringtones).map(([name, src]) => (
          <option key={name} value={src}>
            {name}
          </option>
        ))}
      </select>

      <button
        className="icon-button"
        type="button"
        aria-label={audioTest ? 'Pause ringtone preview' : 'Play ringtone preview'}
        onClick={handleAudioTest}
      >
        {audioTest ? <FiPauseCircle /> : <FiPlayCircle />}
      </button>
    </div>
  );
};

export default Ringtone;
