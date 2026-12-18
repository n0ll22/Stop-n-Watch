import type { ReactNode } from 'react';
import { Link } from 'react-router';

type ToolMiniCardProps = {
  title: string;
  status: string;
  statusLabel: string;
  href: string;
  ariaLabel: string;
  className?: string;
  children: ReactNode;
};

const ToolMiniCard = ({
  title,
  status,
  statusLabel,
  href,
  ariaLabel,
  className = '',
  children,
}: ToolMiniCardProps) => (
  <aside className={`tool-mini-card${className ? ` ${className}` : ''}`} aria-label={ariaLabel}>
    <header className="tool-mini-header">
      <div>
        <p className="tool-mini-title">{title}</p>
        <span className={`tool-mini-status tool-mini-status--${status}`}>{statusLabel}</span>
      </div>
      <Link className="tool-mini-open" to={href}>Open</Link>
    </header>
    {children}
  </aside>
);

export default ToolMiniCard;
