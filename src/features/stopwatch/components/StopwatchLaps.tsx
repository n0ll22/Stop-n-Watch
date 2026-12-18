import { formatElapsedTime } from '../stopwatchTime';
import type { StopwatchLap } from '../stopwatchTypes';

type StopwatchLapsProps = {
  laps: StopwatchLap[];
};

const StopwatchLaps = ({ laps }: StopwatchLapsProps) => (
  <section className="section-divider stopwatch-laps" aria-labelledby="stopwatch-laps-title">
    <header className="stopwatch-laps-header">
      <h2 id="stopwatch-laps-title">Rounds</h2>
      <span>{laps.length} {laps.length === 1 ? 'round' : 'rounds'}</span>
    </header>

    {laps.length === 0 ? (
      <p className="stopwatch-laps-empty">Press Lap while the stopwatch is running to record a round.</p>
    ) : (
      <div className="data-table-wrap stopwatch-laps-table-wrap">
        <table className="data-table stopwatch-laps-table">
          <thead>
            <tr>
              <th scope="col">Round</th>
              <th scope="col">Split time</th>
              <th scope="col">Total time</th>
            </tr>
          </thead>
          <tbody>
            {[...laps].reverse().map((lap) => (
              <tr key={lap.round}>
                <th scope="row">{String(lap.round).padStart(2, '0')}</th>
                <td>{formatElapsedTime(lap.splitMs)}</td>
                <td>{formatElapsedTime(lap.totalMs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </section>
);

export default StopwatchLaps;
