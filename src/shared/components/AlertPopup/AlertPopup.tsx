import React from 'react';
import { FiBell } from 'react-icons/fi';
import './AlertPopup.css';

type AlertPopupProps = {
  onDismiss: () => void;
  eyebrow?: string;
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmDisabled?: boolean;
  onConfirm?: () => void;
};

const AlertPopup: React.FC<AlertPopupProps> = ({
  onDismiss,
  eyebrow = 'Countdown complete',
  title = "Time's up",
  description = 'Your timer has finished.',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmDisabled = false,
  onConfirm,
}) => {
  return (
    <div className="timer-popup-overlay">
      <section
        className="surface-card timer-popup"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="timer-popup-title"
        aria-describedby="timer-popup-description"
      >
        <div className="icon-tile timer-popup-icon" aria-hidden="true">
          <FiBell />
        </div>
        <p className="eyebrow timer-popup-eyebrow">{eyebrow}</p>
        <h2 className="timer-popup-title" id="timer-popup-title">
          {title}
        </h2>
        <p className="timer-popup-description" id="timer-popup-description">
          {description}
        </p>
        {onConfirm ? (
          <div className="timer-popup-actions">
            <button className="button" type="button" onClick={onDismiss} disabled={confirmDisabled}>
              {cancelLabel}
            </button>
            <button
              className="button button--primary"
              type="button"
              onClick={onConfirm}
              disabled={confirmDisabled}
            >
              {confirmLabel}
            </button>
          </div>
        ) : (
          <button className="button button--primary timer-popup-dismiss" type="button" onClick={onDismiss}>
            Dismiss
          </button>
        )}
      </section>
    </div>
  );
};

export default AlertPopup;
