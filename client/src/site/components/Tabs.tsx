import React, { useId, useRef, useState } from 'react';

export interface TabItem {
  id: string;
  label: string;
  content: React.ReactNode;
}

interface TabsProps {
  items: readonly TabItem[];
  label: string;
  tone?: 'light' | 'dark';
}

/** WAI-ARIA tabs with roving tabindex and arrow / Home / End keys. */
export const Tabs: React.FC<TabsProps> = ({ items, label, tone = 'light' }) => {
  const baseId = useId();
  const [selected, setSelected] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const dark = tone === 'dark';

  const focusTab = (index: number) => {
    const next = (index + items.length) % items.length;
    setSelected(next);
    tabRefs.current[next]?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const keys: Record<string, () => void> = {
      ArrowRight: () => focusTab(selected + 1),
      ArrowDown: () => focusTab(selected + 1),
      ArrowLeft: () => focusTab(selected - 1),
      ArrowUp: () => focusTab(selected - 1),
      Home: () => focusTab(0),
      End: () => focusTab(items.length - 1),
    };
    if (keys[e.key]) {
      e.preventDefault();
      keys[e.key]();
    }
  };

  return (
    <div className="site-grid gap-y-10">
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className={`col-span-full flex flex-wrap gap-x-6 lg:col-span-4 lg:flex-col lg:gap-0 ${
          dark ? 'border-veil/10' : 'border-veil/10'
        }`}
      >
        {items.map((item, i) => {
          const isSelected = selected === i;
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              role="tab"
              type="button"
              id={`${baseId}-tab-${item.id}`}
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${item.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setSelected(i)}
              className={`group relative flex min-h-[48px] flex-shrink-0 items-center gap-4 whitespace-nowrap border-b-2 px-1 py-3 text-left font-display text-lg font-bold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset lg:border-b lg:border-l-2 lg:py-5 lg:pl-6 lg:text-display-s ${
                dark
                  ? `focus-visible:ring-aqua lg:border-b-white/10 ${isSelected ? 'border-aqua text-ink' : 'border-transparent text-ink-3 hover:text-ink'}`
                  : `focus-visible:ring-aqua lg:border-b-ink/15 ${isSelected ? 'border-signal text-ink' : 'border-transparent text-ink-2 hover:text-ink'}`
              }`}
            >
              <span className={`hidden font-mono text-meta lg:inline ${dark ? 'text-ink-3' : 'text-ink-3'}`}>0{i + 1}</span>
              {item.label}
            </button>
          );
        })}
      </div>

      {items.map((item, i) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${baseId}-panel-${item.id}`}
          aria-labelledby={`${baseId}-tab-${item.id}`}
          hidden={selected !== i}
          tabIndex={0}
          className="col-span-full focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua lg:col-span-7 lg:col-start-6"
        >
          <div key={selected} className="animate-fade-up">
            {item.content}
          </div>
        </div>
      ))}
    </div>
  );
};
