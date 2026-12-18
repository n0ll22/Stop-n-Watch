import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import type { IScannerControls } from '@zxing/browser';

const FOCUS_MODES = ['continuous', 'single-shot', 'manual'] as const;
type FocusMode = (typeof FOCUS_MODES)[number];
type FocusDistanceRange = { min: number; max: number; step?: number };
type FocusCapabilities = MediaTrackCapabilities & {
  focusMode?: string[];
  focusDistance?: Partial<FocusDistanceRange>;
};
type FocusConstraintSet = MediaTrackConstraintSet & {
  focusMode?: ConstrainDOMString;
  focusDistance?: ConstrainDouble;
};
type FocusSupport =
  | { status: 'loading' }
  | { status: 'unsupported' }
  | { status: 'supported'; modes: FocusMode[]; distance: FocusDistanceRange | null };

const isFocusMode = (mode: string): mode is FocusMode =>
  FOCUS_MODES.some((supportedMode) => supportedMode === mode);

const FOCUS_MODE_LABELS: Record<FocusMode, string> = {
  continuous: 'Continuous autofocus',
  'single-shot': 'Single-shot autofocus',
  manual: 'Manual focus',
};

type BarcodeCameraScannerProps = {
  onDetected: (barcode: string) => void;
  onClose: () => void;
};

const BarcodeCameraScanner = ({ onDetected, onClose }: BarcodeCameraScannerProps) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const onDetectedRef = useRef(onDetected);
  const [error, setError] = useState('');
  const [focusSupport, setFocusSupport] = useState<FocusSupport>({ status: 'loading' });
  const [focusMode, setFocusMode] = useState<FocusMode | ''>('');
  const [focusDistance, setFocusDistance] = useState<number | null>(null);
  const [focusError, setFocusError] = useState('');
  const focusTrackRef = useRef<MediaStreamTrack | null>(null);

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let controls: IScannerControls | undefined;
    let cancelled = false;
    let barcodeFound = false;

    void Promise.all([import('@zxing/browser'), import('@zxing/library')])
      .then(([{ BrowserMultiFormatReader }, { DecodeHintType }]) => {
        if (cancelled) return;
        const reader = new BrowserMultiFormatReader(new Map([[DecodeHintType.TRY_HARDER, true]]));
        return reader.decodeFromConstraints({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        }, video, (result, _decodeError, scannerControls) => {
          controls = scannerControls;
          if (!result || barcodeFound) return;

          const barcode = result.getText().replace(/\s+/g, '');
          if (!/^\d{8,14}$/.test(barcode)) return;

          barcodeFound = true;
          scannerControls.stop();
          onDetectedRef.current(barcode);
        }).then((scannerControls) => {
          controls = scannerControls;
          if (cancelled) {
            scannerControls.stop();
            return;
          }

          const stream = video.srcObject;
          const focusTrack = typeof MediaStream !== 'undefined' && stream instanceof MediaStream
            ? stream.getVideoTracks()[0]
            : undefined;
          if (!focusTrack || typeof focusTrack.getCapabilities !== 'function') {
            setFocusSupport({ status: 'unsupported' });
            return;
          }

          focusTrackRef.current = focusTrack;
          const capabilities = focusTrack.getCapabilities() as FocusCapabilities;
          const reportedDistance = capabilities.focusDistance;
          const distance = reportedDistance &&
            typeof reportedDistance.min === 'number' &&
            Number.isFinite(reportedDistance.min) &&
            typeof reportedDistance.max === 'number' &&
            Number.isFinite(reportedDistance.max)
            ? {
              min: reportedDistance.min,
              max: reportedDistance.max,
              step: reportedDistance.step,
            }
            : null;
          const modes = (capabilities.focusMode ?? []).filter(isFocusMode);
          if (modes.length === 0 && distance) modes.push('manual');
          setFocusSupport(modes.length > 0
            ? { status: 'supported', modes, distance }
            : { status: 'unsupported' });
        });
      })
      .catch((cameraError: unknown) => {
        if (cancelled) return;
        setFocusSupport({ status: 'unsupported' });
        setError(cameraError instanceof Error
          ? cameraError.message
          : 'The camera could not be started. Check browser camera permissions.');
      });

    return () => {
      cancelled = true;
      controls?.stop();
      focusTrackRef.current = null;
      const stream = video.srcObject;
      if (typeof MediaStream !== 'undefined' && stream instanceof MediaStream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      video.srcObject = null;
    };
  }, []);

  const applyFocus = async (mode: FocusMode, distance: number | null) => {
    const track = focusTrackRef.current;
    if (!track) return;

    const constraint: FocusConstraintSet = { focusMode: mode };
    if (mode === 'manual' && distance !== null) constraint.focusDistance = distance;

    setFocusError('');
    try {
      await track.applyConstraints({ advanced: [constraint] });
    } catch (focusFailure) {
      setFocusError(focusFailure instanceof Error
        ? focusFailure.message
        : 'The camera could not apply this focus setting.');
    }
  };

  const handleFocusModeChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const selectedMode = event.currentTarget.value;
    if (!isFocusMode(selectedMode)) {
      setFocusMode('');
      setFocusError('');
      return;
    }

    setFocusMode(selectedMode);
    const range = focusSupport.status === 'supported' ? focusSupport.distance : null;
    const step = range?.step && range.step > 0 ? range.step : null;
    const midpoint = range ? (range.min + range.max) / 2 : null;
    const distance = range && midpoint !== null
      ? step
        ? range.min + Math.round((midpoint - range.min) / step) * step
        : midpoint
      : null;
    if (distance !== null) setFocusDistance(distance);
    void applyFocus(selectedMode, distance);
  };

  const handleFocusDistanceChange = (event: ChangeEvent<HTMLInputElement>) => {
    const distance = Number(event.currentTarget.value);
    setFocusDistance(distance);
    if (focusMode === 'manual') void applyFocus('manual', distance);
  };

  return (
    <section className="calories-camera-scanner" aria-label="Barcode camera scanner">
      <div className="calories-camera-preview">
        <video ref={videoRef} autoPlay muted playsInline aria-label="Camera preview" />
        <span className="calories-camera-target" aria-hidden="true" />
      </div>
      {focusSupport.status === 'loading' && (
        <p className="calories-camera-focus-message" role="status">Checking camera focus controls…</p>
      )}
      {focusSupport.status === 'unsupported' && (
        <p className="calories-camera-focus-message" role="status">
          This camera does not expose adjustable focus controls.
        </p>
      )}
      {focusSupport.status === 'supported' && (
        <div className="calories-camera-focus">
          <label className="calories-field">
            <span>Camera focus</span>
            <select className="field-control" value={focusMode} onChange={handleFocusModeChange}>
              <option value="" disabled>Choose focus mode</option>
              {focusSupport.modes.map((mode) => (
                <option key={mode} value={mode}>{FOCUS_MODE_LABELS[mode]}</option>
              ))}
            </select>
          </label>
          {focusMode === 'manual' && focusSupport.distance && focusSupport.distance.max > focusSupport.distance.min && (
            <label className="calories-camera-focus-distance">
              <span>Focus distance: {focusDistance?.toFixed(2) ?? '—'} diopters</span>
              <input
                type="range"
                min={focusSupport.distance.min}
                max={focusSupport.distance.max}
                step={focusSupport.distance.step && focusSupport.distance.step > 0 ? focusSupport.distance.step : 'any'}
                value={focusDistance ?? focusSupport.distance.min}
                onChange={handleFocusDistanceChange}
              />
            </label>
          )}
          {focusError && <p className="calories-camera-focus-error" role="alert">{focusError}</p>}
        </div>
      )}
      <div className="calories-camera-status">
        <p role={error ? 'alert' : 'status'}>
          {error || 'Center any barcode in the guide and hold steady. The full preview is scanned.'}
        </p>
        <button className="button" type="button" onClick={onClose}>Close camera</button>
      </div>
    </section>
  );
};

export default BarcodeCameraScanner;
