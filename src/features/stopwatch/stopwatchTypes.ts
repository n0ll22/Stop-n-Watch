export type StopwatchStatus = 'idle' | 'running' | 'paused';

export type StopwatchLap = {
  round: number;
  splitMs: number;
  totalMs: number;
};
