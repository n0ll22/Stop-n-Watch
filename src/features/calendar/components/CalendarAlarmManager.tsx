import { useEffect, useRef, useState } from 'react';
import { refreshStoredData } from '../../../shared/data/dataStore';
import AlertPopup from '../../../shared/components/AlertPopup/AlertPopup';
import {
  getEventStartAlarmTime,
  readCalendarEvents,
  type CalendarEvent,
} from '../calendarEvents';

type ScheduledAlarm = {
  id: string;
  title: string;
  ringtone: string;
  kind: 'Event alarm' | 'Reminder';
  scheduledAt: string;
};

const firedAlarmKeys = new Set<string>();

const getScheduledAlarms = (event: CalendarEvent) => [
  ...(event.isAlarmed
    ? [{ kind: 'Event alarm' as const, scheduledAt: getEventStartAlarmTime(event) }]
    : []),
  ...event.reminders.map((scheduledAt) => ({ kind: 'Reminder' as const, scheduledAt })),
];

const CalendarAlarmManager = () => {
  const [alarmQueue, setAlarmQueue] = useState<ScheduledAlarm[]>([]);
  const [readError, setReadError] = useState('');
  const [errorDismissed, setErrorDismissed] = useState(false);
  const [blockedAlarmId, setBlockedAlarmId] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeAlarm = alarmQueue[0];

  useEffect(() => {
    let previousCheck = Date.now();
    let previousError = '';
    let active = true;
    let checking = false;

    const checkAlarms = async () => {
      if (checking) return;
      checking = true;
      const now = Date.now();
      try {
        await refreshStoredData('calendar-events', []);
        if (!active) return;
        const events = readCalendarEvents();
        if (previousError) {
          previousError = '';
          setReadError('');
          setErrorDismissed(false);
        }

        const dueAlarms: ScheduledAlarm[] = [];
        for (const event of events) {
          for (const alarm of getScheduledAlarms(event)) {
            const scheduledTime = new Date(alarm.scheduledAt).getTime();
            const key = `${event.id}:${alarm.kind}:${alarm.scheduledAt}`;
            if (
              Number.isFinite(scheduledTime) &&
              scheduledTime > previousCheck &&
              scheduledTime <= now &&
              !firedAlarmKeys.has(key)
            ) {
              firedAlarmKeys.add(key);
              dueAlarms.push({
                id: key,
                title: event.title,
                ringtone: event.alarm,
                kind: alarm.kind,
                scheduledAt: alarm.scheduledAt,
              });
            }
          }
        }
        if (dueAlarms.length > 0) setAlarmQueue((queue) => [...queue, ...dueAlarms]);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Calendar alarms could not be checked.';
        if (active && message !== previousError) {
          previousError = message;
          setReadError(message);
          setErrorDismissed(false);
        }
      } finally {
        checking = false;
      }
      previousCheck = now;
    };

    const intervalId = window.setInterval(() => void checkAlarms(), 1000);
    void checkAlarms();
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    if (!activeAlarm) {
      audioRef.current?.pause();
      audioRef.current = null;
      return;
    }

    const audio = new Audio(activeAlarm.ringtone);
    audio.loop = true;
    audioRef.current = audio;
    void audio.play().catch(() => setBlockedAlarmId(activeAlarm.id));

    return () => {
      audio.pause();
      audio.currentTime = 0;
      if (audioRef.current === audio) audioRef.current = null;
    };
  }, [activeAlarm]);

  const dismissAlarm = () => setAlarmQueue((queue) => queue.slice(1));
  const playBlockedAlarm = () => {
    if (!audioRef.current || !activeAlarm) return;
    void audioRef.current.play()
      .then(() => setBlockedAlarmId(''))
      .catch(() => setBlockedAlarmId(activeAlarm.id));
  };

  if (activeAlarm) {
    const blocked = blockedAlarmId === activeAlarm.id;
    const formattedTime = new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(activeAlarm.scheduledAt));

    return (
      <AlertPopup
        onDismiss={dismissAlarm}
        eyebrow={activeAlarm.kind}
        title={activeAlarm.title}
        description={blocked
          ? `Scheduled for ${formattedTime}. The browser blocked ringtone playback; choose Play ringtone to try again.`
          : `Scheduled for ${formattedTime}.`}
        {...(blocked ? {
          confirmLabel: 'Play ringtone',
          cancelLabel: 'Dismiss',
          onConfirm: playBlockedAlarm,
        } : {})}
      />
    );
  }

  if (readError && !errorDismissed) {
    return (
      <AlertPopup
        onDismiss={() => setErrorDismissed(true)}
        eyebrow="Calendar"
        title="Alarms unavailable"
        description={readError}
      />
    );
  }

  return null;
};

export default CalendarAlarmManager;
