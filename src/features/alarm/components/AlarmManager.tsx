import { useEffect, useRef, useState } from 'react';
import { refreshStoredData } from '../../../shared/data/dataStore';
import AlertPopup from '../../../shared/components/AlertPopup/AlertPopup';
import { readAlarms } from '../alarms';

type DueAlarm = {
  id: string;
  title: string;
  time: string;
  ringtone: string;
};

const firedAlarmKeys = new Set<string>();

const getDateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const AlarmManager = () => {
  const [alarmQueue, setAlarmQueue] = useState<DueAlarm[]>([]);
  const [readError, setReadError] = useState('');
  const [errorDismissed, setErrorDismissed] = useState(false);
  const [blockedAlarmId, setBlockedAlarmId] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeAlarm = alarmQueue[0];

  useEffect(() => {
    let previousError = '';
    let previousCheck = Date.now();
    let active = true;
    let checking = false;

    const checkAlarms = async () => {
      if (checking) return;
      checking = true;
      const now = new Date();
      const nowTime = now.getTime();
      try {
        await refreshStoredData('scheduled-alarms', []);
        if (!active) return;
        const alarms = readAlarms();
        if (previousError) {
          previousError = '';
          setReadError('');
          setErrorDismissed(false);
        }

        const scheduledDates = [new Date(now), new Date(now)];
        scheduledDates[0].setDate(scheduledDates[0].getDate() - 1);
        const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const dueAlarms: DueAlarm[] = [];

        for (const alarm of alarms) {
          if (!alarm.enabled) continue;

          const [hours, minutes] = alarm.time.split(':').map(Number);
          for (const scheduledDate of scheduledDates) {
            scheduledDate.setHours(hours, minutes, 0, 0);
            const scheduledAt = scheduledDate.getTime();
            const dateKey = getDateKey(scheduledDate);
            const key = `${alarm.id}:${dateKey}`;
            const crossedScheduledTime = scheduledAt > previousCheck && scheduledAt <= nowTime;
            const isCurrentScheduledMinute =
              dateKey === getDateKey(now) &&
              alarm.time === currentTime &&
              nowTime - scheduledAt < 60_000;

            if (
              !alarm.weekdays.includes(scheduledDate.getDay()) ||
              firedAlarmKeys.has(key) ||
              (!crossedScheduledTime && !isCurrentScheduledMinute)
            ) {
              continue;
            }

            firedAlarmKeys.add(key);
            dueAlarms.push({
              id: key,
              title: alarm.title,
              time: alarm.time,
              ringtone: alarm.ringtone,
            });
          }
        }

        if (dueAlarms.length > 0) setAlarmQueue((queue) => [...queue, ...dueAlarms]);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Alarms could not be checked.';
        if (active && message !== previousError) {
          previousError = message;
          setReadError(message);
          setErrorDismissed(false);
        }
      } finally {
        checking = false;
      }
      previousCheck = nowTime;
    };

    void checkAlarms();
    const intervalId = window.setInterval(() => void checkAlarms(), 1000);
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
    return (
      <AlertPopup
        onDismiss={dismissAlarm}
        eyebrow="Alarm"
        title={activeAlarm.title}
        description={blocked
          ? `It's ${activeAlarm.time}. The browser blocked ringtone playback; choose Play ringtone to try again.`
          : `It's ${activeAlarm.time}.`}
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
        eyebrow="Alarms"
        title="Alarms unavailable"
        description={readError}
      />
    );
  }

  return null;
};

export default AlarmManager;
