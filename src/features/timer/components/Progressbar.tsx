import React, { useEffect, useState } from 'react';

type ProgressbarProps = {
  total: number;
  current: number;
};

const Progressbar: React.FC<ProgressbarProps> = ({ total, current }) => {
  const [percent, setPercent] = useState<number>(0);

  const calculateProgress = () => {
    if (total <= 0) {
      setPercent(0);
      return;
    }

    const percent = total <= 0 ? 0 : Math.max(0, Math.min(100, ((total - current) / total) * 100));

    setPercent(() => percent);
  };

  useEffect(() => {
    calculateProgress();
  }, [current]);

  return (
    <div className="progress-bar-container">
      <div className="progress-bar-background">
        <div
          className="progress-bar-prog"
          style={{
            width: `${percent}%`,
          }}
        ></div>
      </div>
    </div>
  );
};

export default Progressbar;
