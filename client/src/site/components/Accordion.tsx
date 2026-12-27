import React, { useId, useState } from 'react';
import { Plus } from 'lucide-react';

interface AccordionProps {
  items: ReadonlyArray<{ q: string; a: string }>;
}

/** Disclosure list; height animates via grid-template-rows, no JS measuring. */
export const Accordion: React.FC<AccordionProps> = ({ items }) => {
  const baseId = useId();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <ul className="divide-y divide-veil/10">
      {items.map((item, i) => {
        const isOpen = open === i;
        const panelId = `${baseId}-panel-${i}`;
        return (
          <li key={item.q}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className="group flex w-full items-start justify-between gap-6 py-6 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua focus-visible:ring-offset-4 focus-visible:ring-offset-paper"
              >
                <span className="text-lg font-semibold text-ink transition-colors group-hover:text-aqua">
                  {item.q}
                </span>
                <Plus
                  size={22}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className={`mt-1 flex-shrink-0 text-ink transition-transform duration-300 ease-editorial ${isOpen ? 'rotate-45' : ''}`}
                />
              </button>
            </h3>
            <div
              id={panelId}
              className={`grid transition-[grid-template-rows] duration-300 ease-editorial ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
            >
              <div className="overflow-hidden" aria-hidden={!isOpen}>
                <p className="max-w-measure pb-7 text-base leading-relaxed text-ink-2">{item.a}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
};
