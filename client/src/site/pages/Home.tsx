import React, { Suspense, lazy, useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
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
import { SplitText } from 'gsap/SplitText';
import { SectionHeading } from '../components/SectionHeading';
import { Reveal } from '../components/Reveal';
import { Tabs } from '../components/Tabs';
import { Accordion } from '../components/Accordion';
import { ScanForm } from '../components/ScanForm';
import { ReportPreview } from '../components/ReportPreview';

const AnalyticsPreview = lazy(() => import('../components/AnalyticsPreview'));
import { HeroCanvas } from '../three/HeroCanvas';
import type { CrystalScene } from '../three/CrystalScene';
import { FAQ, PROCESS_STEPS, ROLES, SCAN_CHECKS, STANDARDS } from '../content';
import { usePageMeta } from '../hooks/usePageMeta';
import { gsap, prefersReducedMotion, ScrollTrigger } from '../lib/smooth-scroll';

gsap.registerPlugin(SplitText);

const EXAMPLES = ['w3.org/WAI/demos/bad', 'wikipedia.org', 'gov.uk'];
const CHECK_ICONS = [Contrast, ImageIcon, FormInput, Keyboard, Tags, LayoutTemplate];
const STEP_ICONS = [ScanLine, ShieldCheck, Wrench, FileDown];
const MARQUEE = [
  '1.1.1 Non-text content',
  '1.3.1 Info and relationships',
  '1.4.3 Contrast (minimum)',
  '1.4.11 Non-text contrast',
  '2.1.1 Keyboard',
  '2.4.4 Link purpose',
  '2.4.7 Focus visible',
  '2.5.8 Target size',
  '3.1.1 Language of page',
  '3.3.2 Labels or instructions',
  '4.1.2 Name, role, value',
];

const FEATURES = [
  { icon: ScanLine, title: 'Real-browser scanning', body: 'Pages are rendered in headless Chromium, so scripts, styles and dynamic content are tested as users see them.' },
  { icon: Code2, title: 'Code-level fixes', body: 'Every issue comes with the failing selector, the HTML snippet and a suggested fix you can copy.' },
  { icon: FileDown, title: 'PDF audit reports', body: 'Download a complete audit report — score, charts and every issue — to share with your team.' },
  { icon: Palette, title: 'Contrast & palette tools', body: 'Measure any colour pair against WCAG thresholds and get compliant alternatives for your brand palette.' },
];

export const Home: React.FC = () => {
  usePageMeta('');
  const sceneRef = useRef<CrystalScene | null>(null);
  const canvasWrap = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const storyRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState(0);
  const [resolved, setResolved] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);

  const handleScene = useCallback((s: CrystalScene | null) => {
    sceneRef.current = s;
  }, []);

  useLayoutEffect(() => {
    const reduced = prefersReducedMotion();
    const ctx = gsap.context(() => {
      // Hero headline: line-by-line rise (SplitText keeps an aria-label on the heading)
      if (!reduced && titleRef.current) {
        const split = SplitText.create(titleRef.current, { type: 'lines,words', linesClass: 'split-line', aria: 'auto' });
        gsap.from(split.words, { yPercent: 110, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.045, delay: 0.15 });
        gsap.from('[data-hero-fade]', { y: 24, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.08, delay: 0.55 });
      }

      // Scroll story: hero top → story end drives the 3D scene 0 → 1
      ScrollTrigger.create({
        trigger: heroRef.current,
        start: 'top top',
        endTrigger: storyRef.current,
        end: 'bottom bottom',
        onUpdate: (self) => {
          const p = self.progress;
          sceneRef.current?.setProgress(p);
          setResolved(Math.round(Math.min(1, Math.max(0, (p - 0.08) / 0.85)) * 100));
        },
      });
      ScrollTrigger.create({
        trigger: storyRef.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => setStep(Math.min(PROCESS_STEPS.length - 1, Math.floor(self.progress * PROCESS_STEPS.length))),
      });

      // Fade the WebGL layer out once the story is over, and stop rendering it
      gsap.to(canvasWrap.current, {
        opacity: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: '#after-story',
          start: 'top 85%',
          end: 'top 25%',
          scrub: true,
          onLeave: () => sceneRef.current?.stop(),
          onEnterBack: () => sceneRef.current?.start(),
        },
      });
    });
    return () => ctx.revert();
  }, []);

  const current = PROCESS_STEPS[step];
  const StepIcon = STEP_ICONS[step];

  return (
    <>
      <HeroCanvas ref={canvasWrap} onScene={handleScene} onReady={() => setSceneReady(true)} className="transition-opacity duration-700" />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[1] bg-[#071330] transition-opacity duration-1000 ${sceneReady ? 'opacity-0' : 'opacity-100'}`}
      />

      <div className="relative z-10">
        <div className="theme-navy" data-nav-theme="navy">
        {/* ── Hero ───────────────────────────────────────────── */}
        <section ref={heroRef} aria-labelledby="hero-title" className="site-container relative flex min-h-[calc(100svh-72px)] flex-col justify-end pb-14 pt-[38vh] lg:justify-center lg:pt-10">
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 -left-[20vw] w-[85vw] max-w-[70rem] bg-[radial-gradient(ellipse_at_30%_55%,rgba(7,19,48,0.85),rgba(7,19,48,0.55)_45%,transparent_72%)]" />
          <div className="relative max-w-3xl">
            <p data-hero-fade className="chip">
              <span className="h-1.5 w-1.5 rounded-full bg-aqua shadow-[0_0_12px_2px_rgba(45,224,207,0.7)]" />
              Website accessibility scanner · WCAG 2.2 AA
            </p>
            <h1
              ref={titleRef}
              id="hero-title"
              className="mt-7 font-display text-display-xl font-extrabold text-ink [text-wrap:balance] lg:text-[clamp(4rem,6.6vw,7.25rem)]"
            >
              Find every barrier. Fix it fast.
            </h1>
            <p data-hero-fade className="mt-7 max-w-xl text-lead text-ink-2">
              Paste a link. AccessIQ renders your site in a real browser, tests it against WCAG 2.2 AA, and hands
              you a scored report with code-level fixes and a downloadable PDF.
            </p>
            <div data-hero-fade className="glass mt-9 max-w-2xl p-4 sm:p-5">
              <ScanForm />
            </div>
            <p data-hero-fade className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ink-3">
              <span>Try:</span>
              {EXAMPLES.map((ex) => (
                <Link
                  key={ex}
                  to={`/scan?url=${encodeURIComponent(`https://${ex}`)}`}
                  className="rounded-full border border-veil/10 bg-veil/[0.04] px-3 py-1 font-mono text-[12px] text-ink-2 backdrop-blur transition-colors hover:border-aqua/50 hover:text-ink"
                >
                  {ex}
                </Link>
              ))}
            </p>
          </div>
          <a
            href="#story"
            data-hero-fade
            className="mt-14 hidden w-fit items-center gap-3 font-mono text-meta uppercase text-ink-3 transition-colors hover:text-ink lg:inline-flex"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-veil/15">
              <ArrowDown size={15} className="animate-bounce motion-reduce:animate-none" aria-hidden="true" />
            </span>
            Scroll to see a scan
          </a>
        </section>

        {/* ── Marquee ────────────────────────────────────────── */}
        <div className="marquee overflow-hidden border-y border-veil/[0.08] bg-paper/40 py-5 backdrop-blur-md" aria-hidden="true">
          <div className="marquee-track">
            {[...MARQUEE, ...MARQUEE].map((m, i) => (
              <span key={i} className="flex items-center gap-8 whitespace-nowrap pr-8 font-display text-2xl font-extrabold text-ink/80 sm:text-3xl">
                {m}
                <span className="h-2 w-2 rotate-45 bg-aqua/70" />
              </span>
            ))}
          </div>
        </div>
        <p className="sr-only">AccessIQ checks WCAG success criteria including {MARQUEE.join(', ')}.</p>

        {/* ── Scroll story ───────────────────────────────────── */}
        <section id="story" ref={storyRef} aria-labelledby="story-title" className="relative" style={{ height: `${PROCESS_STEPS.length * 100}vh` }}>
          <h2 id="story-title" className="sr-only">
            How a scan works
          </h2>
          <div className="sticky top-0 flex h-[100svh] items-end pb-10 lg:items-center lg:pb-0">
            <div className="site-container grid w-full gap-6 lg:grid-cols-[minmax(0,26rem)_1fr]">
              <div className="glass-strong p-7 sm:p-9" aria-live="polite">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-meta uppercase text-aqua">
                    Step {String(step + 1).padStart(2, '0')} / {String(PROCESS_STEPS.length).padStart(2, '0')}
                  </span>
                  <StepIcon size={20} className="text-aqua" aria-hidden="true" />
                </div>
                <div key={step} className="animate-fade-up">
                  <p className="mt-8 font-display text-display-l font-extrabold text-ink">{current.verb}</p>
                  <h3 className="mt-3 text-lg font-semibold text-ink">{current.title}</h3>
                  <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-2">{current.body}</p>
                </div>
                <div className="mt-8 flex gap-1.5" aria-hidden="true">
                  {PROCESS_STEPS.map((s, i) => (
                    <span key={s.verb} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i <= step ? 'bg-aqua' : 'bg-veil/10'}`} />
                  ))}
                </div>
              </div>
              <div className="hidden items-end justify-end lg:flex">
                <div className="glass px-5 py-4 text-right" aria-hidden="true">
                  <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-3">Issues resolved · illustration</p>
                  <p className="mt-1 font-display text-4xl font-extrabold text-ink tabular-nums">{resolved}%</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        </div>

        {/* Light sheet slides up over the navy 3D scene */}
        <div id="after-story" className="relative overflow-x-clip rounded-t-[2rem] bg-paper shadow-[0_-40px_80px_-30px_rgba(2,8,24,0.7)] sm:rounded-t-[3rem]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[40rem] rounded-t-[inherit] bg-[radial-gradient(50rem_26rem_at_20%_0%,rgba(37,99,255,0.10),transparent_70%),radial-gradient(40rem_24rem_at_90%_10%,rgba(20,140,255,0.08),transparent_70%)]" />
          {/* ── Proof: sample report ───────────────────────────── */}
          <section aria-labelledby="proof-title" className="py-section">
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

          {/* ── Analytics preview ──────────────────────────────── */}
          <section aria-labelledby="analytics-title" className="pb-section">
            <div className="site-container grid grid-cols-[minmax(0,1fr)] items-center gap-14 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="lg:order-2">
                <p className="font-mono text-meta uppercase text-ink-2">
                  The workspace
                </p>
                <h2 id="analytics-title" className="mt-6 font-display text-display-l font-extrabold text-ink [text-wrap:balance]">
                  Every page, every issue, <span className="text-gradient">every trend.</span>
                </h2>
                <p className="mt-6 max-w-lg text-lead text-ink-2">
                  Scan a whole site, then explore it: scores per page, issues by severity and category, the WCAG criteria
                  they break, and how each scan compares with the last.
                </p>
                <Link to="/app?data=sample" className="site-btn-secondary mt-8">
                  Explore the sample workspace <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
                </Link>
              </div>
              <Suspense fallback={<div className="h-[26rem] rounded-3xl bg-veil/[0.03]" />}>
                <AnalyticsPreview />
              </Suspense>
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
                <Reveal as="li" key={c.name} delay={i * 60} className="glass glass-hover p-7">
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
                <Reveal as="li" key={step.verb} delay={i * 90} className="glass relative overflow-hidden p-7">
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
              <Reveal key={f.title} delay={i * 70} className="glass glass-hover flex gap-5 p-7 sm:p-8">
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
          <div className="glass-strong p-6 sm:p-10 lg:p-14">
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
                  className="glass glass-hover group flex h-full flex-col p-7 focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua sm:p-9"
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
          <div className="glass px-6 sm:px-8">
            <Accordion items={FAQ} />
          </div>
        </div>
      </section>

      {/* ── Closing scan ───────────────────────────────────── */}
      <section aria-labelledby="cta-title" className="site-container pb-section">
        <Reveal className="glass-strong relative overflow-hidden p-8 sm:p-14">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-aqua/20 blur-3xl" aria-hidden="true" />
          <div className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-violet/20 blur-3xl" aria-hidden="true" />
          <h2 id="cta-title" className="relative max-w-3xl font-display text-display-l font-extrabold text-ink [text-wrap:balance]">
            What would your website <span className="text-gradient">score right now?</span>
          </h2>
          <div className="relative mt-10 max-w-3xl">
            <ScanForm />
          </div>
        </Reveal>
      </section>
        </div>
      </div>
    </>
  );
};

export default Home;
