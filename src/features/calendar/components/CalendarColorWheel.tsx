import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

type HsvColor = {
  hue: number;
  saturation: number;
  value: number;
};

type CalendarColorWheelProps = {
  value: string;
  onChange: (value: string) => void;
};

const isHexColor = (color: string) => /^#[\da-f]{6}$/i.test(color);

const hexToHsv = (hex: string): HsvColor => {
  const red = parseInt(hex.slice(1, 3), 16) / 255;
  const green = parseInt(hex.slice(3, 5), 16) / 255;
  const blue = parseInt(hex.slice(5, 7), 16) / 255;
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const difference = maximum - minimum;
  let hue = 0;

  if (difference > 0) {
    if (maximum === red) hue = 60 * (((green - blue) / difference) % 6);
    else if (maximum === green) hue = 60 * ((blue - red) / difference + 2);
    else hue = 60 * ((red - green) / difference + 4);
  }

  return {
    hue: (hue + 360) % 360,
    saturation: maximum === 0 ? 0 : difference / maximum,
    value: maximum,
  };
};

const hsvToHex = ({ hue, saturation, value }: HsvColor) => {
  const chroma = value * saturation;
  const section = hue / 60;
  const secondary = chroma * (1 - Math.abs((section % 2) - 1));
  const offset = value - chroma;
  const [red, green, blue] =
    section < 1 ? [chroma, secondary, 0]
      : section < 2 ? [secondary, chroma, 0]
        : section < 3 ? [0, chroma, secondary]
          : section < 4 ? [0, secondary, chroma]
            : section < 5 ? [secondary, 0, chroma]
              : [chroma, 0, secondary];

  return `#${[red, green, blue]
    .map((channel) => Math.round((channel + offset) * 255).toString(16).padStart(2, '0'))
    .join('')}`;
};

const CalendarColorWheel = ({ value, onChange }: CalendarColorWheelProps) => {
  const normalizedValue = isHexColor(value) ? value : '#4385df';
  const hsv = hexToHsv(normalizedValue);
  const [hexInput, setHexInput] = useState(normalizedValue);
  const dragging = useRef(false);
  const markerStyle = {
    left: `${50 + Math.sin((hsv.hue * Math.PI) / 180) * 42}%`,
    top: `${50 - Math.cos((hsv.hue * Math.PI) / 180) * 42}%`,
  };

  const commitColor = (color: HsvColor) => {
    const hex = hsvToHex(color);
    setHexInput(hex);
    onChange(hex);
  };

  const setHueFromPointer = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left - bounds.width / 2;
    const y = event.clientY - bounds.top - bounds.height / 2;
    if (Math.hypot(x, y) < Math.min(bounds.width, bounds.height) * 0.27) return;
    const hue = (Math.atan2(y, x) * 180 / Math.PI + 450) % 360;
    commitColor({ ...hsv, hue });
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    setHueFromPointer(event);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) setHueFromPointer(event);
  };

  const handlePointerUp = () => {
    dragging.current = false;
  };

  const handleWheelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const steps = event.shiftKey ? 10 : 1;
    let hue = hsv.hue;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') hue += steps;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') hue -= steps;
    else if (event.key === 'Home') hue = 0;
    else if (event.key === 'End') hue = 359;
    else return;

    event.preventDefault();
    commitColor({ ...hsv, hue: (hue + 360) % 360 });
  };

  return (
    <fieldset className="calendar-color-picker">
      <legend>Tag color</legend>
      <div className="calendar-color-picker-body">
        <div
          className="calendar-color-wheel"
          role="slider"
          aria-label="Color hue"
          aria-valuemin={0}
          aria-valuemax={359}
          aria-valuenow={Math.round(hsv.hue)}
          aria-valuetext={`${Math.round(hsv.hue)} degrees hue`}
          tabIndex={0}
          onKeyDown={handleWheelKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <span
            className="calendar-color-wheel-preview"
            style={{ backgroundColor: normalizedValue }}
            aria-hidden="true"
          />
          <span className="calendar-color-wheel-marker" style={markerStyle} aria-hidden="true" />
        </div>
        <div className="calendar-color-controls">
          <label className="calendar-color-range">
            <span>Saturation</span>
            <input
              type="range"
              min="0"
              max="100"
              value={Math.round(hsv.saturation * 100)}
              onChange={(event) => {
                const saturation = Number(event.currentTarget.value) / 100;
                commitColor({ ...hsv, saturation });
              }}
            />
          </label>
          <label className="calendar-color-range">
            <span>Brightness</span>
            <input
              type="range"
              min="0"
              max="100"
              value={Math.round(hsv.value * 100)}
              onChange={(event) => {
                const brightness = Number(event.currentTarget.value) / 100;
                commitColor({ ...hsv, value: brightness });
              }}
            />
          </label>
          <label className="calendar-color-hex">
            <span>Hex color</span>
            <input
              className="field-control"
              type="text"
              aria-label="Hex color"
              maxLength={7}
              spellCheck={false}
              value={hexInput}
              onChange={(event) => {
                const color = event.currentTarget.value;
                setHexInput(color);
                if (isHexColor(color)) onChange(color);
              }}
              onBlur={() => {
                if (!isHexColor(hexInput)) setHexInput(normalizedValue);
              }}
            />
          </label>
        </div>
      </div>
    </fieldset>
  );
};

export default CalendarColorWheel;
