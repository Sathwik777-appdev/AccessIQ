import React, { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Code2,
  Contrast,
  FileDown,
  FormInput,
  Image as ImageIcon,
  Keyboard,
  LayoutTemplate,
  Palette,
  ScanLine,
  ShieldCheck,
  Tags,
  Wrench,
} from 'lucide-react';
import { SectionHeading } from '../components/SectionHeading';
import { Reveal } from '../components/Reveal';
import { Tabs } from '../components/Tabs';
import { Accordion } from '../components/Accordion';
import { ScanForm } from '../components/ScanForm';
import { ReportPreview } from '../components/ReportPreview';
import { COMPANY_URL, FAQ, PROCESS_STEPS, ROLES, SCAN_CHECKS, STANDARDS } from '../content';
import { usePageMeta } from '../hooks/usePageMeta';

const AnalyticsPreview = lazy(() => import('../components/AnalyticsPreview'));

const EXAMPLES = ['w3.org/WAI/demos/bad', 'wikipedia.org', 'gov.uk'];
const CHECK_ICONS = [Contrast, ImageIcon, FormInput, Keyboard, Tags, LayoutTemplate];
const STEP_ICONS = [ScanLine, ShieldCheck, Wrench, FileDown];

const FEATURES = [
  { icon: ScanLine, title: 'Real-browser scanning', body: 'Pages are rendered in headless Chromium, so scripts, styles and dynamic content are tested as users see them.' },
  { icon: Code2, title: 'Code-level fixes', body: 'Every issue comes with the failing selector, the HTML snippet and a suggested fix you can copy.' },
  { icon: FileDown, title: 'PDF audit reports', body: 'Download a complete audit report — score, charts and every issue — to share with your team.' },
  { icon: Palette, title: 'Contrast & palette tools', body: 'Measure any colour pair against WCAG thresholds and get compliant alternatives for your brand palette.' },
];

export const Home: React.FC = () => {
  usePageMeta('');

  return (
    <>
      {/* ── Hero ───────────────────────────────────────────── */}
      <section
        aria-labelledby="hero-title"
        className="site-container grid grid-cols-[minmax(0,1fr)] items-center gap-12 pb-section pt-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:pt-16"
      >
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-signal/20 bg-signal/[0.06] px-3 py-1 font-mono text-meta uppercase text-signal-deep">
            <span className="h-1.5 w-1.5 rounded-full bg-signal" aria-hidden="true" />
            Latest problems need latest solutions
          </p>
          <h1 id="hero-title" className="mt-6 font-display text-display-l font-extrabold text-ink [text-wrap:balance]">
            Scan your website <span className="text-gradient">for free.</span>
          </h1>
          <p className="mt-6 font-display text-display-s font-extrabold text-ink [text-wrap:balance]">
            Built your app with AI? Forgot about accessibility?
          </p>
          <p className="mt-4 max-w-xl text-lead text-ink-2">
            Use <strong className="font-semibold text-ink">AccessIQ</strong>, a website accessibility scanner built by{' '}
            <a href={COMPANY_URL} target="_blank" rel="noopener noreferrer" className="link-underline font-semibold text-ink">
              Yugnext-AI
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            . Paste a link and get a scored WCAG 2.2 AA report with code-level fixes and a PDF you can share.
          </p>
          <div className="panel mt-8 max-w-2xl p-4 sm:p-5">
            <ScanForm />
          </div>
          <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ink-3">
            <span>Try:</span>
            {EXAMPLES.map((ex) => (
              <Link
                key={ex}
                to={`/scan?url=${encodeURIComponent(`https://${ex}`)}`}
                className="rounded-full border border-veil/10 bg-paper-2 px-3 py-1 font-mono text-[12px] text-ink-2 transition-colors hover:border-signal/40 hover:text-ink"
              >
                {ex}
              </Link>
            ))}
          </p>
        </div>
        <Suspense fallback={<div className="panel h-[26rem]" />}>
          <AnalyticsPreview />
        </Suspense>
      </section>

          {/* ── Proof: sample report ───────────────────────────── */}
          <section aria-labelledby="proof-title" className="pb-section">
            <div className="site-container grid grid-cols-[minmax(0,1fr)] items-center gap-14 lg:grid-cols-[1fr_1fr]">
              <div>
                <p className="font-mono text-meta uppercase text-ink-2">
                  <span className="text-aqua">00</span> · The result
                </p>
                <h2 id="proof-title" className="mt-6 font-display text-display-l font-extrabold text-ink [text-wrap:balance]">
                  A report your whole team <span className="text-gradient">can act on.</span>
                </h2>
                <p className="mt-6 max-w-lg text-lead text-ink-2">
                  A score and grade, charts by severity and WCAG principle, every issue with its fix, and a PDF you can
                  send to anyone.
                </p>
              </div>
              <ReportPreview />
            </div>
          </section>

      {/* ── 01 What a scan checks ──────────────────────────── */}
      <section aria-labelledby="checks-title" className="py-section">
        <div className="site-container">
          <SectionHeading
            index="01"
            eyebrow="What a scan checks"
            id="checks-title"
            title="The barriers people actually hit, found in under a minute."
            lead="Every issue is tied to the WCAG success criterion it breaks and the exact elements on your page."
          />
          <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SCAN_CHECKS.map((c, i) => {
              const Icon = CHECK_ICONS[i];
              return (
                <Reveal as="li" key={c.name} delay={i * 60} className="panel panel-hover p-7">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-aqua/25 to-[#5B9BFF]/20 ring-1 ring-veil/10">
                    <Icon size={20} className="text-aqua" aria-hidden="true" />
                  </span>
                  <h3 className="mt-6 font-display text-display-s font-extrabold text-ink">{c.name}</h3>
                  <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-2">{c.detail}</p>
                </Reveal>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ── 02 Process ─────────────────────────────────────── */}
      <section aria-labelledby="process-title" className="py-section">
        <div className="site-container">
          <SectionHeading
            index="02"
            eyebrow="How it works"
            id="process-title"
            title="From a link to a fixed website."
            lead="No install, no code snippet, no browser extension. Scan, fix, and scan again to prove it."
          />
          <ol className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS_STEPS.map((step, i) => {
              const Icon = STEP_ICONS[i];
              return (
                <Reveal as="li" key={step.verb} delay={i * 90} className="panel relative overflow-hidden p-7">
                  <span className="absolute right-5 top-3 font-display text-6xl font-extrabold text-veil/[0.05]" aria-hidden="true">
                    0{i + 1}
                  </span>
                  <Icon size={22} className="text-aqua" aria-hidden="true" />
                  <p className="mt-8 font-display text-display-s font-extrabold text-ink">{step.verb}</p>
                  <h3 className="mt-3 text-base font-semibold text-ink">{step.title}</h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-2">{step.body}</p>
                </Reveal>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ── 03 Features ────────────────────────────────────── */}
      <section aria-labelledby="features-title" className="py-section">
        <div className="site-container">
          <SectionHeading index="03" eyebrow="Features" id="features-title" title="More than a list of errors." />
          <div className="mt-14 grid gap-4 md:grid-cols-2">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={i * 70} className="panel panel-hover flex gap-5 p-7 sm:p-8">
                <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-veil/[0.06] ring-1 ring-veil/10">
                  <f.icon size={22} className="text-signal" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-ink">{f.title}</h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-2">{f.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── 04 Roles ───────────────────────────────────────── */}
      <section aria-labelledby="roles-title" className="py-section">
        <div className="site-container">
          <div className="panel p-6 sm:p-10 lg:p-14">
            <SectionHeading index="04" eyebrow="Who it’s for" id="roles-title" title="One scan, useful to everyone who ships the site." />
            <div className="mt-12">
              <Tabs
                label="Who AccessIQ is for"
                items={ROLES.map((role) => ({
                  id: role.id,
                  label: role.label,
                  content: (
                    <>
                      <p className="font-display text-display-m font-extrabold text-ink [text-wrap:balance]">{role.headline}</p>
                      <ul className="mt-8 grid gap-3">
                        {role.points.map((point) => (
                          <li
                            key={point}
                            className="flex items-start gap-4 rounded-xl border border-veil/[0.07] bg-veil/[0.03] px-4 py-3.5 text-base text-ink"
                          >
                            <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-aqua" aria-hidden="true" />
                            {point}
                          </li>
                        ))}
                      </ul>
                    </>
                  ),
                }))}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── 05 Standards ───────────────────────────────────── */}
      <section aria-labelledby="standards-title" className="py-section">
        <div className="site-container">
          <SectionHeading index="05" eyebrow="Standards" id="standards-title" title="Mapped to the standards that matter." />
          <ul className="mt-14 grid gap-4 md:grid-cols-2">
            {STANDARDS.map((s, i) => (
              <Reveal as="li" key={s.code} delay={i * 70}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="panel panel-hover group flex h-full flex-col p-7 focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua sm:p-9"
                >
                  <div className="flex items-start justify-between gap-6">
                    <span className="font-display text-display-m font-extrabold text-ink">{s.code}</span>
                    <ArrowUpRight
                      size={22}
                      strokeWidth={1.5}
                      aria-hidden="true"
                      className="text-ink-3 transition-transform duration-300 ease-editorial group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-aqua"
                    />
                  </div>
                  <p className="mt-2 text-sm font-semibold text-ink">
                    {s.name} <span className="font-normal text-ink-2">· {s.body}</span>
                  </p>
                  <p className="mt-5 max-w-measure text-[0.9375rem] leading-relaxed text-ink-2">{s.summary}</p>
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </Reveal>
            ))}
          </ul>
          <p className="mt-8 text-[0.9375rem] text-ink-2">
            New to these standards?{' '}
            <Link to="/standards" className="link-underline font-semibold text-signal-deep">
              Read our plain-language guide
            </Link>
            .
          </p>
        </div>
      </section>

      {/* ── 06 FAQ ─────────────────────────────────────────── */}
      <section aria-labelledby="faq-title" className="py-section">
        <div className="site-container grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <p className="font-mono text-meta uppercase text-ink-2">
              <span className="text-aqua">06</span> · Questions
            </p>
            <h2 id="faq-title" className="mt-6 font-display text-display-m font-extrabold text-ink">
              What teams ask first.
            </h2>
          </div>
          <div className="panel px-6 sm:px-8">
            <Accordion items={FAQ} />
          </div>
        </div>
      </section>

      {/* ── Closing scan ───────────────────────────────────── */}
      <section aria-labelledby="cta-title" className="site-container pb-section">
        <Reveal className="panel relative overflow-hidden p-8 sm:p-14">
          <h2 id="cta-title" className="relative max-w-3xl font-display text-display-l font-extrabold text-ink [text-wrap:balance]">
            What would your website <span className="text-gradient">score right now?</span>
          </h2>
          <div className="relative mt-10 max-w-3xl">
            <ScanForm />
          </div>
        </Reveal>
      </section>
    </>
  );
};

export default Home;
