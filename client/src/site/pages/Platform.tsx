import React, { useEffect, useState } from 'react';
import { ButtonLink } from '../components/ButtonLink';
import { Reveal } from '../components/Reveal';
import { usePageMeta } from '../hooks/usePageMeta';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { AccentCanvas } from '../three/AccentCanvas';

const MODULES = [
  {
    id: 'scanning',
    name: 'Scanning',
    title: 'Any URL, scanned the same way every time.',
    body: 'Paste a link and AccessIQ loads it in a real headless browser, runs every axe-core rule for WCAG 2.2 AA, and saves the result. Crawl a whole domain to scan many pages in one go, and keep the history to see whether a site is getting better or worse.',
    points: ['Single-page and whole-domain scans', 'Severity breakdown per scan', 'Dashboard of every site you scan', 'Scan history and trend direction'],
    fragment: 'scorecard',
  },
  {
    id: 'remediation',
    name: 'Remediation',
    title: 'A queue engineers can actually work through.',
    body: 'Issues from every scan are grouped by rule and ranked by severity, affected users and effort. Each one carries the failing selector, the offending markup and a suggested fix — copyable, or exported as a patch.',
    points: ['Ranked by impact and effort', 'Suggested code fixes and patch diffs', 'Filters by severity, principle and effort', 'CSV export of the action plan'],
    fragment: 'diff',
  },
  {
    id: 'verification',
    name: 'Verification',
    title: 'Proof that the fix worked — and nothing else broke.',
    body: 'Compare any two scans. AccessIQ separates violations that were resolved, those that remain, and any that were newly introduced, with pass-rate and severity change side by side.',
    points: ['Before-and-after comparison', 'Resolved, remaining and introduced rules', 'Severity change by level', 'Dated scan references'],
    fragment: 'compare',
  },
  {
    id: 'reporting',
    name: 'Reporting',
    title: 'Documents for the people who sign off.',
    body: 'Turn any scan into a shareable report: an executive summary per site, a portfolio brief with a 30-day plan, a WCAG / GIGW checkpoint matrix with a draft accessibility statement, and an assessment certificate tied to a specific scan.',
    points: ['Executive report per site', 'Portfolio brief and scorecard CSV', 'GIGW matrix and statement draft', 'Print and save as PDF'],
    fragment: 'report',
  },
  {
    id: 'tools',
    name: 'Specialist checks',
    title: 'The barriers automated rules miss.',
    body: 'Focused tools for problems a standard rule set doesn’t cover well: how focus actually moves through a page, whether a brand palette can meet contrast, how a page reads to someone with low vision, and whether Indian-language content is declared and rendered correctly.',
    points: ['Keyboard focus-order tracer', 'Palette contrast tuner', 'Vision and colour-blindness simulator', 'Indic language and Unicode font check'],
    fragment: 'tools',
  },
] as const;

type FragmentKind = (typeof MODULES)[number]['fragment'];

/** Small typographic product fragments — illustrative, not live data. */
const Fragment: React.FC<{ kind: FragmentKind }> = ({ kind }) => {
  const frame = 'glass-strong p-5 sm:p-6 font-mono text-[12px] text-ink-2';
  switch (kind) {
    case 'scorecard':
      return (
        <div className={frame}>
          <div className="grid grid-cols-[1fr_auto_auto] gap-x-6 border-b border-veil/[0.07] pb-2 text-[10px] uppercase tracking-wider text-ink-3">
            <span>Site</span>
            <span>Pass</span>
            <span>Critical</span>
          </div>
          {[
            ['example-store.com', 92, 0],
            ['docs.example.io', 71, 2],
            ['blog.example.net', 48, 7],
          ].map(([name, pass, crit]) => (
            <div key={name as string} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-6 border-b border-veil/[0.07] py-2.5 last:border-0">
              <span className="truncate font-sans text-[13px] font-medium text-ink">{name}</span>
              <span className="tabular-nums">{pass}%</span>
              <span className={`tabular-nums ${Number(crit) > 0 ? 'text-verdict-fail' : 'text-verdict-pass'}`}>{crit}</span>
            </div>
          ))}
        </div>
      );
    case 'diff':
      return (
        <div className={`${frame} space-y-1 leading-relaxed`}>
          <p className="text-ink-3">form/apply.html · WCAG 1.3.1</p>
          <p className="bg-verdict-fail/[0.07] px-2 text-verdict-fail">- &lt;input placeholder="Email"&gt;</p>
          <p className="bg-verdict-pass/[0.08] px-2 text-verdict-pass">+ &lt;label for="app-no"&gt;Application number&lt;/label&gt;</p>
          <p className="bg-verdict-pass/[0.08] px-2 text-verdict-pass">+ &lt;input id="app-no" autocomplete="off"&gt;</p>
          <p className="pt-2 text-ink-3">Effort · under 15 minutes</p>
        </div>
      );
    case 'compare':
      return (
        <div className={`${frame} grid grid-cols-3 gap-4 text-center`}>
          {[
            ['Resolved', '12', 'text-verdict-pass'],
            ['Remaining', '3', 'text-ink'],
            ['Introduced', '0', 'text-ink'],
          ].map(([label, value, tone]) => (
            <div key={label}>
              <p className={`font-display text-3xl font-extrabold ${tone}`}>{value}</p>
              <p className="mt-1 text-[10px] uppercase tracking-wider text-ink-3">{label}</p>
            </div>
          ))}
        </div>
      );
    case 'report':
      return (
        <div className={`${frame} space-y-2.5`}>
          <p className="font-sans text-[13px] font-bold text-ink">Executive brief · portfolio</p>
          <div className="h-1.5 w-full bg-veil/10" />
          <div className="h-1.5 w-5/6 bg-veil/10" />
          <div className="h-1.5 w-2/3 bg-veil/10" />
          <div className="grid grid-cols-3 gap-2 pt-2">
            {['Pass rate', 'Critical', 'Grade'].map((k) => (
              <div key={k} className="border border-veil/[0.07] p-2">
                <p className="text-[9px] uppercase tracking-wider text-ink-3">{k}</p>
                <div className="mt-1.5 h-2 w-8 bg-veil/10" />
              </div>
            ))}
          </div>
        </div>
      );
    case 'tools':
      return (
        <div className={`${frame} flex flex-wrap items-center gap-2`}>
          {['Tab 1 → Skip link', 'Tab 2 → Search', 'Tab 3 → Menu', 'Tab 4 → Trap ✕'].map((step, i) => (
            <span
              key={step}
              className={`border px-2 py-1 ${i === 3 ? 'border-verdict-fail text-verdict-fail' : 'border-veil/10 text-ink-2'}`}
            >
              {step}
            </span>
          ))}
        </div>
      );
  }
};

export const Platform: React.FC = () => {
  usePageMeta(
    'Platform',
    'Scan any website for accessibility issues, fix them with suggested code, verify with re-scans and share reports.',
  );
  const [current, setCurrent] = useState<string>(MODULES[0].id);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const activeIndex = Math.max(0, MODULES.findIndex((m) => m.id === current));

  // Highlight the module index entry for the section currently in view
  useEffect(() => {
    const sections = MODULES.map((m) => document.getElementById(m.id)).filter(Boolean) as HTMLElement[];
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setCurrent(visible[0].target.id);
      },
      { rootMargin: '-35% 0px -55% 0px' },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div className="theme-navy navy-band -mt-[72px] pt-[72px]" data-nav-theme="navy">
      <header className="site-container pb-16 pt-12 lg:pb-24 lg:pt-20">
        {!isDesktop && <AccentCanvas variant="modules" active={0} className="-mx-4 mb-4 h-72" />}
        <div className="site-grid gap-y-8">
          <p className="col-span-full meta-label">Platform</p>
          <h1 className="col-span-full font-display text-display-xl font-extrabold text-ink lg:col-span-10">
            Everything after you paste the link.
          </h1>
          <p className="col-span-full max-w-measure text-lead text-ink-2 lg:col-span-6 lg:col-start-7">
            A scan is the start. AccessIQ also tells you how to fix each issue, proves the fix worked, and produces the reports people ask for.
          </p>
        </div>
      </header>
      </div>

      <div className="site-container pb-section">
        <div className="site-grid">
          <nav aria-label="Platform modules" className="col-span-full hidden lg:col-span-3 lg:block">
            <div className="sticky top-24 pt-10">
            <ol>
              {MODULES.map((m, i) => (
                <li key={m.id}>
                  <a
                    href={`#${m.id}`}
                    aria-current={current === m.id ? 'true' : undefined}
                    className={`flex items-baseline gap-4 border-l-2 py-2.5 pl-5 text-[0.9375rem] font-semibold transition-colors duration-200 ${
                      current === m.id ? 'border-signal text-ink' : 'border-veil/[0.07] text-ink-3 hover:text-ink'
                    }`}
                  >
                    <span className="font-mono text-meta">0{i + 1}</span>
                    {m.name}
                  </a>
                </li>
              ))}
            </ol>
            {isDesktop && (
              <figure className="mt-6">
                <AccentCanvas variant="modules" tone="light" active={activeIndex} className="-ml-6 h-64 xl:h-72" />
                <figcaption className="mt-1 pl-5 font-mono text-[11px] uppercase tracking-[0.1em] text-ink-3" aria-hidden="true">
                  Module {String(activeIndex + 1).padStart(2, '0')} · {MODULES[activeIndex].name}
                </figcaption>
              </figure>
            )}
            </div>
          </nav>

          <div className="col-span-full lg:col-span-9 lg:col-start-4">
            {MODULES.map((m, i) => (
              <section
                key={m.id}
                id={m.id}
                aria-labelledby={`${m.id}-title`}
                className="scroll-mt-24 border-b border-veil/10 py-14 last:border-b-0 lg:py-20"
              >
                <Reveal className="grid gap-10 md:grid-cols-9 md:gap-x-6">
                  <div className="md:col-span-5">
                    <p className="font-mono text-meta uppercase text-signal">
                      0{i + 1} · {m.name}
                    </p>
                    <h2 id={`${m.id}-title`} className="mt-5 font-display text-display-m font-extrabold text-ink [text-wrap:balance]">
                      {m.title}
                    </h2>
                    <p className="mt-6 text-base leading-relaxed text-ink-2">{m.body}</p>
                    <ul className="mt-8 grid gap-x-6 sm:grid-cols-2">
                      {m.points.map((p) => (
                        <li key={p} className="border-t border-veil/10 py-3 text-[0.9375rem] text-ink">
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <figure className="md:col-span-4 md:pt-12">
                    <Fragment kind={m.fragment} />
                    <figcaption className="mt-2 font-mono text-[11px] text-ink-3">Illustrative example</figcaption>
                  </figure>
                </Reveal>
              </section>
            ))}
          </div>
        </div>
      </div>

      <section aria-labelledby="platform-cta" className="pb-section">
        <div className="site-container"><div className="glass-strong site-grid items-end gap-y-10 p-8 sm:p-14">
          <h2 id="platform-cta" className="col-span-full font-display text-display-l font-extrabold [text-wrap:balance] lg:col-span-8">
            Start with a scan of your own website.
          </h2>
          <div className="col-span-full lg:col-span-4">
            <ButtonLink to="/scan" variant="inverse" className="w-full">
              Scan a website
            </ButtonLink>
          </div>
        </div>
        </div>
      </section>
    </>
  );
};

export default Platform;
