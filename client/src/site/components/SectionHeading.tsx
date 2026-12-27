import React from 'react';

interface SectionHeadingProps {
  index?: string;
  eyebrow: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
  id?: string;
  tone?: 'light' | 'dark';
  as?: 'h1' | 'h2';
}

/**
 * Editorial section opener: mono index + eyebrow on a hairline rule,
 * then a display heading set in the 12-column grid.
 */
export const SectionHeading: React.FC<SectionHeadingProps> = ({
  index,
  eyebrow,
  title,
  lead,
  id,
  tone = 'light',
  as: Heading = 'h2',
}) => {
  const dark = tone === 'dark';
  return (
    <div className="site-grid gap-y-6">
      <div
        className={`col-span-full flex items-baseline gap-4 border-t pt-4 font-mono text-meta uppercase ${
          dark ? 'border-veil/10 text-ink-2' : 'border-veil/10 text-ink-2'
        }`}
      >
        {index && <span className={dark ? 'text-aqua' : 'text-signal'}>{index}</span>}
        <span>{eyebrow}</span>
      </div>
      <Heading
        id={id}
        className={`col-span-full lg:col-span-8 font-display text-display-m font-extrabold ${dark ? 'text-ink' : 'text-ink'}`}
      >
        {title}
      </Heading>
      {lead && (
        <p className={`col-span-full lg:col-span-6 text-lead ${dark ? 'text-ink-2' : 'text-ink-2'}`}>{lead}</p>
      )}
    </div>
  );
};
