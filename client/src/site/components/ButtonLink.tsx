import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

type Variant = 'primary' | 'secondary' | 'inverse';

interface ButtonLinkProps {
  to: string;
  variant?: Variant;
  children: React.ReactNode;
  className?: string;
  arrow?: boolean;
}

const VARIANT_CLASS: Record<Variant, string> = {
  primary: 'site-btn-primary',
  secondary: 'site-btn-secondary',
  inverse: 'site-btn-inverse',
};

/** Router-aware call-to-action. External URLs render a plain anchor. */
export const ButtonLink: React.FC<ButtonLinkProps> = ({ to, variant = 'primary', children, className = '', arrow = true }) => {
  const content = (
    <>
      <span>{children}</span>
      {arrow && <ArrowRight size={18} strokeWidth={1.75} className="btn-arrow" aria-hidden="true" />}
    </>
  );
  const cls = `${VARIANT_CLASS[variant]} ${className}`;
  if (/^(https?:|mailto:)/.test(to)) {
    return (
      <a href={to} className={cls}>
        {content}
      </a>
    );
  }
  return (
    <Link to={to} className={cls}>
      {content}
    </Link>
  );
};
