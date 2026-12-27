import React from 'react';
import { useInView } from '../hooks/useInView';

interface RevealProps {
  as?: 'div' | 'li' | 'section' | 'header' | 'p';
  delay?: number;
  className?: string;
  children: React.ReactNode;
}

/** Fades content up once as it scrolls into view. Static under reduced motion. */
export const Reveal: React.FC<RevealProps> = ({ as: Tag = 'div', delay = 0, className = '', children }) => {
  const { ref, inView } = useInView<HTMLElement>();
  return (
    <Tag
      ref={ref as React.Ref<never>}
      className={`reveal ${inView ? 'is-visible' : ''} ${className}`}
      style={{ '--reveal-delay': `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
};
