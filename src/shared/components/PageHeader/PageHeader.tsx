import type { ReactNode } from 'react';

type PageHeaderProps = {
  eyebrow: string;
  title: string;
  titleId: string;
  description?: ReactNode;
  className?: string;
  status?: {
    value: string;
    label: string;
  };
  children?: ReactNode;
};

const PageHeader = ({
  eyebrow,
  title,
  titleId,
  description,
  className = '',
  status,
  children,
}: PageHeaderProps) => (
  <header className={`page-header${className ? ` ${className}` : ''}`}>
    <div>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="page-title" id={titleId}>{title}</h1>
      {description}
    </div>
    {status && (
      <span className="status-pill">
        <span className={`status-dot status-dot--${status.value}`} aria-hidden="true" />
        {status.label}
      </span>
    )}
    {children}
  </header>
);

export default PageHeader;
