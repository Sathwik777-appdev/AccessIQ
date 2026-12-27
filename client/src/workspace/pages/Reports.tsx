import React, { useMemo, useState } from 'react';
import { AlertCircle, Check, Download, Loader2, Sparkles } from 'lucide-react';
import { ScoreRing } from '../../site/components/ScoreRing';
import { SEVERITY_META } from '../../site/lib/score';
import { useWorkspace } from '../data/WorkspaceContext';
import { SEVERITY_ORDER, SITE_SCORE_METHOD, summariseScan } from '../data/analyse';
import { STANDARD_LABEL } from '../data/rules';
import { executiveSummary, topFixes } from '../lib/report-content';
import { buildFixPrompt } from '../lib/ai-fix-prompt';
import { PageIntro, Panel, SampleBadge, SeverityBadge, formatDate, plural } from '../components/ui';
import { LoadingState } from '../components/States';
import { ScorePill } from './Pages';

const DocSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="border-t border-[#E2E7F0] pt-6">
    <h3 className="font-display text-lg font-bold text-[#0A1634]">{title}</h3>
    <div className="mt-3">{children}</div>
  </section>
);

export const Reports: React.FC = () => {
  const { current, loading } = useWorkspace();
  const [pdf, setPdf] = useState<'idle' | 'working' | 'error'>('idle');
  const [copied, setCopied] = useState<'idle' | 'done' | 'error'>('idle');
  const summary = useMemo(() => (current ? summariseScan(current) : null), [current]);

  if (loading || !current || !summary) return <LoadingState label="Preparing report" />;

  const download = async () => {
    setPdf('working');
    try {
      const { downloadSiteReport } = await import('../lib/site-report-pdf');
      await downloadSiteReport(current);
      setPdf('idle');
    } catch {
      setPdf('error');
    }
  };

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(buildFixPrompt(current, summary));
      setCopied('done');
    } catch {
      setCopied('error');
    }
    window.setTimeout(() => setCopied('idle'), 2500);
  };

  const pagesSorted = [...summary.pageSummaries].sort((a, b) => a.score - b.score);

  return (
    <>
      <PageIntro
        eyebrow="Reports"
        title="Accessibility report"
        lead="A shareable PDF: score and summary, every issue found and where it is, then a ready-made prompt for fixing it all with an AI coding assistant."
        actions={
          <>
            <button type="button" onClick={copyPrompt} className="site-btn-secondary min-h-[42px] px-4 text-sm">
              {copied === 'done' ? <Check size={16} aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />}
              {copied === 'done' ? 'Prompt copied' : 'Copy AI prompt'}
            </button>
            <button type="button" onClick={download} disabled={pdf === 'working'} className="site-btn-primary min-h-[42px] px-4 text-sm">
              {pdf === 'working' ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}
              {pdf === 'working' ? 'Building PDF…' : 'Download PDF'}
            </button>
          </>
        }
      />
      <p role="status" className="sr-only">
        {copied === 'done' ? 'AI fix prompt copied to the clipboard.' : ''}
      </p>
      {copied === 'error' && (
        <p role="alert" className="mb-4 flex items-center gap-2 text-sm font-medium text-verdict-fail">
          <AlertCircle size={16} aria-hidden="true" /> Your browser blocked copying. The prompt is also in the PDF.
        </p>
      )}
      {pdf === 'error' && (
        <p role="alert" className="mb-4 flex items-center gap-2 text-sm font-medium text-verdict-fail">
          <AlertCircle size={16} aria-hidden="true" /> The PDF couldn’t be generated. Try again.
        </p>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
        {/* Document preview: always rendered as a white page, like the PDF */}
        <article aria-label="Report preview" className="relative overflow-hidden rounded-2xl bg-white text-[#0A1634] shadow-[0_0_0_1px_rgba(10,22,52,0.06),0_40px_80px_-40px_rgba(22,52,140,0.35)]">
          <header className="theme-navy navy-band px-6 pb-8 pt-7 sm:px-10">
            <div className="flex items-center justify-between gap-4">
              <img src="/logo-on-dark.png" alt="AccessIQ" width={855} height={174} className="h-6 w-auto" />
              <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-2">Website accessibility report</span>
            </div>
            <h2 className="mt-10 break-all font-display text-3xl font-extrabold text-ink sm:text-4xl">{current.host}</h2>
            <p className="mt-2 break-all font-mono text-sm text-ink-2">{current.rootUrl}</p>
            <p className="mt-6 text-xs text-ink-3">
              Scanned {formatDate(current.startedAt, true)} · {STANDARD_LABEL[current.config.standard]} · {plural(summary.pages, 'page')} · axe-core
            </p>
          </header>

          <div className="space-y-8 px-6 py-8 sm:px-10">
            {current.source === 'sample' && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#5B4BDB]/30 bg-[#F3F1FF] px-4 py-3 text-sm">
                <SampleBadge />
                <span>Generated for demonstration. These findings are not the result of scanning a real website.</span>
              </div>
            )}

            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <ScoreRing score={summary.score} size={128} label="Site accessibility score" />
              <div className="flex-1">
                <p className="font-display text-2xl font-extrabold">
                  Grade {summary.grade.letter} · {summary.grade.label}
                </p>
                <p className="mt-1 text-sm text-[#586684]">
                  {summary.findings.toLocaleString()} failing elements · {plural(summary.rulesFailed, 'rule')} · {plural(summary.pages, 'page')}
                </p>
                <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {SEVERITY_ORDER.map((s) => (
                    <li key={s} className="relative overflow-hidden rounded-lg border border-[#E2E7F0] px-3 py-2">
                      <span className={`absolute inset-x-0 top-0 h-[3px] ${SEVERITY_META[s].bg}`} aria-hidden="true" />
                      <span className="block font-display text-xl font-extrabold tabular-nums">{summary.bySeverity[s]}</span>
                      <span className="block text-[11px] uppercase tracking-wide text-[#586684]">{SEVERITY_META[s].label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <DocSection title="Executive summary">
              <div className="space-y-3 text-[0.95rem] leading-relaxed text-[#374666]">
                {executiveSummary(current, summary).map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-[#586684]">Scoring: {SITE_SCORE_METHOD}</p>
            </DocSection>

            <DocSection title="WCAG success criteria with failures">
              <div className="relative overflow-x-auto">
                <table className="w-full min-w-[32rem] text-left text-sm">
                  <thead className="text-xs uppercase tracking-wide text-[#586684]">
                    <tr className="border-b border-[#E2E7F0]">
                      <th scope="col" className="py-2 pr-4 font-semibold">Criterion</th>
                      <th scope="col" className="py-2 pr-4 font-semibold">Level</th>
                      <th scope="col" className="py-2 pr-4 font-semibold">Principle</th>
                      <th scope="col" className="py-2 pr-4 text-right font-semibold">Elements</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.criteria.map((c) => (
                      <tr key={c.ref.criterion} className="border-b border-[#EEF2F9] last:border-0">
                        <th scope="row" className="py-2 pr-4 font-medium">
                          {c.ref.criterion} {c.ref.name}
                        </th>
                        <td className="py-2 pr-4">{c.ref.level}</td>
                        <td className="py-2 pr-4 text-[#374666]">{c.principle}</td>
                        <td className="py-2 pr-4 text-right tabular-nums">{c.findings}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </DocSection>

            <DocSection title="Affected pages">
              <ul className="divide-y divide-[#EEF2F9]">
                {pagesSorted.slice(0, 8).map((p) => (
                  <li key={p.page.id} className="flex items-center gap-4 py-2 text-sm">
                    <span className="min-w-0 flex-1 truncate font-mono text-[13px]">{p.page.path}</span>
                    <span className="tabular-nums text-[#586684]">{p.findings} issues</span>
                    <ScorePill score={p.score} />
                  </li>
                ))}
              </ul>
              {pagesSorted.length > 8 && <p className="mt-2 text-xs text-[#586684]">The PDF lists all {pagesSorted.length} pages.</p>}
            </DocSection>

            <DocSection title="Recommended fixes">
              <ol className="space-y-4">
                {topFixes(summary).map((f, i) => (
                  <li key={f.title} className="grid grid-cols-[2rem_1fr] gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EEF3FF] font-mono text-xs font-bold text-[#1D54F0]">{i + 1}</span>
                    <div>
                      <p className="flex flex-wrap items-center gap-2 font-semibold">
                        {f.title} <SeverityBadge severity={summary.groups[i].rule.severity} />
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-[#374666]">{f.fix}</p>
                      <p className="mt-1 text-xs text-[#586684]">
                        {f.elements} elements on {f.pages} {f.pages === 1 ? 'page' : 'pages'}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </DocSection>
          </div>
        </article>

        <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <Panel title="What’s in the PDF">
            <ul className="space-y-2 text-sm text-ink-2">
              {['Cover with score and grade', 'Executive summary', 'Issues by severity and WCAG criteria', `All ${summary.pages} affected pages`, 'Recommended fixes, highest impact first', `Every issue found (${summary.rulesFailed}) and each affected element`, 'A detailed prompt to fix them with AI'].map((x) => (
                <li key={x} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-signal" aria-hidden="true" />
                  {x}
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Fix with AI">
            <p className="text-sm text-ink-2">
              The last pages of the PDF hold a prompt listing every issue, where it is and how to fix it. Paste it into Claude Code, Cursor, GitHub Copilot or ChatGPT with your site’s code, or use <strong className="font-semibold text-ink">Copy AI prompt</strong> to skip retyping it.
            </p>
          </Panel>
        </aside>
      </div>
    </>
  );
};

export default Reports;
