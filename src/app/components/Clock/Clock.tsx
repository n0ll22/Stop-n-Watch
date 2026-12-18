import { useState, useEffect } from 'react';

function Clock() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const intervalId = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => {
      clearInterval(intervalId);
    };
  }, []);

  return (
    <div className="clock">
      <h2>{time.toLocaleTimeString()}</h2>
      <h3>{time.toLocaleDateString('hu-HU')}</h3>
    </div>
  );
}

export default Clock;
