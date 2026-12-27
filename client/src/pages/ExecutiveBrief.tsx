import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Printer,
  Share2,
  FileCheck2,
  ArrowLeft,
  Scale,
  CheckCircle2,
  Building,
  Users,
  Award,
  Download,
  BarChart3,
  ExternalLink,
  X,
  Info,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { api, ScanTarget, DashboardSummary } from '../services/api';
import { sanitizeUrl, escapeCsvCell } from '../lib/sanitize-url';

/** Optional deployment-level branding; falls back to neutral wording. */
const ORG_NAME = (import.meta.env.VITE_ORG_NAME as string | undefined)?.trim() || '';

const PRINCIPLE_COPY: Record<string, { who: string; detail: string }> = {
  Perceivable: {
    who: 'Low-vision, blind & elderly users',
    detail: 'Insufficient colour contrast, missing text alternatives and uncaptioned media prevent content from being perceived.',
  },
  Operable: {
    who: 'Keyboard & switch-device users',
    detail: 'Keyboard traps, missing focus indicators and inaccessible controls block navigation without a mouse.',
  },
  Understandable: {
    who: 'Users with cognitive or language needs',
    detail: 'Unlabelled form fields, unclear errors and undeclared page language make services hard to complete.',
  },
  Robust: {
    who: 'Screen reader & assistive-tech users',
    detail: 'Invalid markup and incorrect ARIA prevent assistive technologies from interpreting the interface reliably.',
  },
};

function gradeFor(passRate: number): string {
  return passRate >= 95 ? 'A+' : passRate >= 85 ? 'A' : passRate >= 70 ? 'B' : passRate >= 50 ? 'C' : 'F';
}

export const ExecutiveBrief: React.FC = () => {
  const { language } = useLanguage();
  const [targets, setTargets] = useState<ScanTarget[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCertificate, setShowCertificate] = useState(false);

  useEffect(() => {
    Promise.all([api.fetchTargets(), api.fetchDashboardSummary()])
      .then(([t, s]) => {
        setTargets(t);
        setSummary(s);
      })
      .catch((err) => console.warn('Could not load scorecard data:', err))
      .finally(() => setLoading(false));
  }, []);

  const today = useMemo(() => new Date(), []);
  const issuedOn = today.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const memoRef = `AIQ-BRIEF-${today.toISOString().slice(0, 10).replace(/-/g, '')}`;

  const audited = targets.filter((t) => t.lastScanPassRate !== null && t.lastScanPassRate !== undefined);
  const belowThreshold = audited.filter((t) => (t.lastScanPassRate ?? 0) < 70);
  const belowPct = audited.length > 0 ? Math.round((belowThreshold.length / audited.length) * 100) : 0;
  const totals = audited.reduce(
    (acc, t) => ({
      critical: acc.critical + (t.lastScanViolationsBySeverity?.critical ?? 0),
      serious: acc.serious + (t.lastScanViolationsBySeverity?.serious ?? 0),
      all: acc.all + (t.lastScanTotalViolations ?? 0),
    }),
    { critical: 0, serious: 0, all: 0 },
  );
  const principles = [...(summary?.violationsByPrinciple ?? [])].sort((a, b) => b.value - a.value);
  const topPrinciple = principles[0];

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppShare = () => {
    const text =
      `*AccessIQ Accessibility Compliance Brief* (${issuedOn})\n\n` +
      `• Portals monitored: ${targets.length} (${audited.length} audited)\n` +
      `• Average WCAG 2.2 AA pass rate: ${summary?.overallPassRate ?? 0}%\n` +
      `• Portals below 70%: ${belowThreshold.length}\n` +
      `• Open critical issues: ${totals.critical}\n\n` +
      `Full brief: ${window.location.origin}/executive-brief`;
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer',
    );
  };

  const handleExportScorecardCSV = () => {
    if (targets.length === 0) return;
    const headers = [
      'Rank',
      'Portal Name',
      'Classification',
      'Target URL',
      'Pass Rate %',
      'Total Violations',
      'Critical',
      'Serious',
      'Moderate',
      'Minor',
      'Compliance Grade',
      'Last Scanned At',
    ];

    const sorted = [...targets].sort(
      (a, b) => (b.lastScanPassRate ?? 0) - (a.lastScanPassRate ?? 0),
    );

    const rows = sorted.map((t, idx) => {
      const passRate = t.lastScanPassRate ?? 0;
      const grade =
        passRate >= 95 ? 'A+' : passRate >= 85 ? 'A' : passRate >= 70 ? 'B' : passRate >= 50 ? 'C' : 'F';
      const sev = t.lastScanViolationsBySeverity;
      return [
        idx + 1,
        escapeCsvCell(t.siteName),
        escapeCsvCell(t.siteType),
        escapeCsvCell(t.url),
        t.lastScanPassRate ?? 'N/A',
        t.lastScanTotalViolations ?? 0,
        sev?.critical ?? 0,
        sev?.serious ?? 0,
        sev?.moderate ?? 0,
        sev?.minor ?? 0,
        escapeCsvCell(grade),
        escapeCsvCell(t.lastScannedAt ? new Date(t.lastScannedAt).toISOString() : 'Never'),
      ];
    });

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `accessiq-compliance-scorecard-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const primaryTarget = audited.length > 0
    ? [...audited].sort((a, b) => (b.lastScanPassRate ?? 0) - (a.lastScanPassRate ?? 0))[0]
    : null;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Action Bar — Hidden on Print */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden animate-fade-up">
        <Link to="/dashboard" className="btn-secondary">
          <ArrowLeft size={16} />
          <span>{language === 'kn' ? 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಹಿಂತಿರುಗಿ' : 'Back to Dashboard'}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleExportScorecardCSV} disabled={targets.length === 0} className="btn-secondary btn-sm">
            <Download size={14} className="text-slate-500" />
            <span>Scorecard CSV</span>
          </button>
          <button type="button" onClick={handleWhatsAppShare} className="btn-secondary btn-sm" aria-label="Share brief summary on WhatsApp">
            <Share2 size={14} className="text-emerald-600" />
            <span>Share</span>
          </button>
          <button type="button" onClick={handlePrint} className="btn-secondary btn-sm" aria-label="Print brief or save as PDF">
            <Printer size={14} className="text-slate-500" />
            <span>Print / PDF</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCertificate(true)}
            disabled={!primaryTarget}
            className="btn-dark btn-sm"
            title={primaryTarget ? 'Generate an assessment certificate for the top-scoring portal' : 'Run an audit first'}
          >
            <Award size={14} className="text-amber-400" />
            <span>Assessment certificate</span>
          </button>
        </div>
      </div>

      {showCertificate && primaryTarget && (
        <AssessmentCertificateModal onClose={() => setShowCertificate(false)} target={primaryTarget} />
      )}

      {/* Executive Brief Document */}
      <article className="bg-white rounded-3xl border border-slate-200 shadow-elevated p-8 sm:p-12 text-slate-900 print:shadow-none print:border-none print:p-0 animate-fade-up">
        {/* Document Header */}
        <div className="border-b-2 border-slate-900 pb-6 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
            <div className="flex items-start gap-4">
              <img src="/logo.png" alt="AccessIQ" className="h-12 object-contain" />
              <div>
                <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-slate-500 block">
                  {ORG_NAME ? `Prepared for ${ORG_NAME}` : 'Executive Brief'}
                </span>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight leading-tight mt-1">
                  {language === 'kn'
                    ? 'ಡಿಜಿಟಲ್ ಪ್ರವೇಶಿಸುವಿಕೆ ಅನುಸರಣಾ ಕಾರ್ಯನಿರ್ವಾಹಕ ವಿವರಣೆ'
                    : 'Digital Accessibility Compliance Brief'}
                </h1>
                <p className="text-xs text-slate-600 mt-1">
                  Status of monitored portals against WCAG 2.2 AA and GIGW 3.0, with a recommended remediation plan.
                </p>
              </div>
            </div>

            <dl className="text-left sm:text-right text-xs font-mono text-slate-700 space-y-0.5 flex-shrink-0">
              <div><dt className="inline font-bold">REF: </dt><dd className="inline">{memoRef}</dd></div>
              <div><dt className="inline font-bold">DATE: </dt><dd className="inline">{issuedOn}</dd></div>
              <div><dt className="inline font-bold">SCOPE: </dt><dd className="inline">{targets.length} portals · {audited.length} audited</dd></div>
            </dl>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200 text-xs text-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="font-bold text-slate-900 block mb-1">INTENDED AUDIENCE</span>
              <ul className="space-y-0.5 text-slate-700">
                <li>• Digital service and portal owners</li>
                <li>• Web development and vendor teams</li>
                <li>• Accessibility, compliance and grievance officers</li>
              </ul>
            </div>
            <div>
              <span className="font-bold text-slate-900 block mb-1">STANDARDS & REFERENCES</span>
              <ul className="space-y-0.5 text-slate-700">
                <li>• Rights of Persons with Disabilities Act, 2016 (Sections 42 & 46)</li>
                <li>• Guidelines for Indian Government Websites (GIGW 3.0)</li>
                <li>• W3C Web Content Accessibility Guidelines (WCAG) 2.2, Level AA</li>
                <li>• IS 17802 — Accessibility for ICT Products and Services</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Section 1: Executive Summary */}
        <section className="space-y-3 mb-8">
          <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm uppercase tracking-wide">
            <Scale size={18} className="text-primary-600" />
            <h2>1. Executive Summary</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            Public-facing digital services are required to be accessible to persons with disabilities under the RPwD Act, 2016 and the
            Guidelines for Indian Government Websites. This brief summarises the latest automated audit results for every portal
            monitored in AccessIQ and sets out a prioritised plan to close the remaining gaps.
          </p>
          {audited.length > 0 ? (
            <div className="p-4 bg-amber-50 border-l-4 border-amber-500 rounded-r-xl text-xs sm:text-sm text-amber-950 leading-relaxed">
              <strong>Key finding:</strong> {belowThreshold.length} of {audited.length} audited portals ({belowPct}%) score below the
              70% WCAG 2.2 AA pass threshold. Across all portals, the latest scans record <strong>{totals.all.toLocaleString()} issues</strong>,
              including <strong>{totals.critical} critical</strong> and <strong>{totals.serious} serious</strong>
              {topPrinciple && topPrinciple.value > 0 && (
                <>, concentrated in the <strong>{topPrinciple.name}</strong> principle</>
              )}
              .
            </div>
          ) : (
            <div className="p-4 bg-slate-50 border-l-4 border-slate-400 rounded-r-xl text-xs sm:text-sm text-slate-700">
              {loading ? 'Loading audit results…' : 'No audits have been completed yet. Run a scan from Monitored Sites to populate this brief.'}
            </div>
          )}
        </section>

        {/* Section 2: Barriers by principle (data-driven) */}
        <section className="space-y-3 mb-8">
          <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm uppercase tracking-wide">
            <Users size={18} className="text-primary-600" />
            <h2>2. Barriers Detected, by WCAG Principle</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {principles.map((p) => {
              const copy = PRINCIPLE_COPY[p.name];
              return (
                <div key={p.name} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 shadow-2xs">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="text-xs font-bold text-slate-900">{p.name}</h3>
                    <span className="font-mono text-xs font-bold tabular-nums" style={{ color: p.color }}>
                      {p.value} issues
                    </span>
                  </div>
                  {copy && (
                    <>
                      <p className="text-[11px] font-semibold text-slate-700">{copy.who}</p>
                      <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">{copy.detail}</p>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 3: Capabilities */}
        <section className="space-y-3 mb-8">
          <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm uppercase tracking-wide">
            <Building size={18} className="text-primary-600" />
            <h2>3. How AccessIQ Supports Remediation</h2>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-800">
            {[
              ['Continuous automated audits', 'Every monitored portal is re-scanned with axe-core against WCAG 2.2 AA, with history retained for trend analysis.'],
              ['Prioritised remediation queue', 'Issues are ranked by severity and user impact, with copyable code fixes and patch diffs for engineering teams.'],
              ['Before / after verification', 'Comparison scans prove which barriers were removed and flag any regressions introduced.'],
              ['Audit-ready reporting', 'Per-portal executive reports, CSV scorecards and accessibility statements support compliance reviews.'],
            ].map(([title, detail]) => (
              <li key={title} className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-emerald-600 flex-shrink-0 mt-0.5" />
                <span><strong>{title}:</strong> {detail}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Section 4: National & District Portal Accessibility Scorecard */}
        <section className="space-y-4 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-900 font-black text-sm uppercase tracking-wide">
              <BarChart3 size={18} className="text-primary-600" />
              <h2>4. Portal Compliance Scorecard</h2>
            </div>
            <span className="text-[11px] font-bold text-slate-500 uppercase">
              Automated axe-core audit records
            </span>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Monitored Portals
              </div>
              <div className="text-xl font-black text-slate-900 mt-0.5">
                {targets.length}
              </div>
            </div>
            <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                Average Pass Rate
              </div>
              <div className="text-xl font-black text-emerald-700 mt-0.5">
                {summary?.overallPassRate ?? 0}%
              </div>
            </div>
            <div className="p-3 rounded-xl border border-amber-200 bg-amber-50">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                Avg Violations / Site
              </div>
              <div className="text-xl font-black text-amber-700 mt-0.5">
                {summary?.avgViolationsPerSite ?? 0}
              </div>
            </div>
            <div className="p-3 rounded-xl border border-indigo-200 bg-indigo-50">
              <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                Conformance Engine
              </div>
              <div className="text-xs font-black text-indigo-800 mt-1">
                WCAG 2.2 AA / GIGW 3.0
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden text-xs shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full divide-y divide-slate-200 text-left">
                <thead className="bg-slate-100 font-bold text-slate-800 text-[11px] uppercase tracking-wider">
                  <tr>
                    <th scope="col" className="px-3 py-2.5">Rank</th>
                    <th scope="col" className="px-3 py-2.5">Portal Name</th>
                    <th scope="col" className="px-3 py-2.5">Classification</th>
                    <th scope="col" className="px-3 py-2.5 text-center">Pass Rate</th>
                    <th scope="col" className="px-3 py-2.5 text-center">Total Issues</th>
                    <th scope="col" className="px-3 py-2.5 text-center">Grade</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {targets.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                        {loading ? 'Loading compliance records…' : 'No monitored portals yet.'}
                      </td>
                    </tr>
                  ) : (
                    [...targets]
                      .sort((a, b) => (b.lastScanPassRate ?? 0) - (a.lastScanPassRate ?? 0))
                      .map((t, idx) => {
                        const passRate = t.lastScanPassRate ?? 0;
                        const grade =
                          passRate >= 95
                            ? 'A+'
                            : passRate >= 85
                              ? 'A'
                              : passRate >= 70
                                ? 'B'
                                : passRate >= 50
                                  ? 'C'
                                  : 'F';

                        const gradeStyle =
                          grade === 'A+' || grade === 'A'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : grade === 'B'
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : grade === 'C'
                                ? 'bg-orange-100 text-orange-800 border-orange-300'
                                : 'bg-rose-100 text-rose-800 border-rose-300';

                        const statusLabel =
                          grade === 'A+'
                            ? 'Exemplary'
                            : grade === 'A'
                              ? 'Compliant'
                              : grade === 'B'
                                ? 'Remediation Req.'
                                : grade === 'C'
                                  ? 'Major Barriers'
                                  : 'Non-Compliant';

                        return (
                          <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-3 py-2 font-mono font-bold text-slate-500">
                              #{idx + 1}
                            </td>
                            <td className="px-3 py-2">
                              <Link
                                to={`/sites/${t.id}`}
                                className="font-bold text-slate-900 hover:text-primary-600 transition-colors"
                              >
                                {t.siteName}
                              </Link>
                              <a
                                href={sanitizeUrl(t.url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-mono text-[10px] text-slate-400 hover:text-primary-600 truncate max-w-xs flex items-center gap-1"
                              >
                                <span>{t.url.replace(/^https?:\/\//, '')}</span>
                                <ExternalLink size={9} />
                              </a>
                            </td>
                            <td className="px-3 py-2">
                              <span className="capitalize text-[11px] font-semibold text-slate-600">
                                {t.siteType.replace('-', ' ')}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-center font-bold">
                              {t.lastScanPassRate !== null && t.lastScanPassRate !== undefined ? (
                                <span
                                  className={
                                    passRate >= 80
                                      ? 'text-emerald-700'
                                      : passRate >= 60
                                        ? 'text-amber-700'
                                        : 'text-rose-700'
                                  }
                                >
                                  {passRate}%
                                </span>
                              ) : (
                                <span className="text-slate-400 italic">Pending</span>
                              )}
                            </td>
                            <td className="px-3 py-2 text-center font-mono font-semibold text-slate-800">
                              {t.lastScanTotalViolations ?? '—'}
                            </td>
                            <td className="px-3 py-2 text-center">
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-[11px] font-black border ${gradeStyle}`}
                              >
                                {grade}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-right">
                              <span className="text-[11px] font-semibold text-slate-700">
                                {statusLabel}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Section 5: 30-Day Plan (derived from current results) */}
        <section className="space-y-3 mb-8">
          <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm uppercase tracking-wide">
            <FileCheck2 size={18} className="text-primary-600" />
            <h2>5. Recommended 30-Day Remediation Plan</h2>
          </div>
          <div className="border border-slate-200 rounded-xl overflow-hidden text-xs shadow-xs">
            <div className="grid grid-cols-3 bg-slate-100 p-2.5 font-bold text-slate-800 border-b border-slate-200">
              <div>Phase</div>
              <div>Activities</div>
              <div>Outcome</div>
            </div>
            {[
              [
                'Days 1–7 · Baseline',
                `Re-audit all ${targets.length} portals${targets.length - audited.length > 0 ? `, including ${targets.length - audited.length} not yet scanned` : ''}; assign owners per portal.`,
                'Confirmed baseline and accountable owner for each portal.',
              ],
              [
                'Days 8–20 · Remediate',
                `Resolve ${totals.critical} critical and ${totals.serious} serious issues first, starting with the ${belowThreshold.length} portals below 70%.`,
                'Critical barriers removed from high-traffic journeys.',
              ],
              [
                'Days 21–30 · Verify',
                'Run comparison scans, publish accessibility statements, and schedule recurring monitoring.',
                'Verified improvement with before/after evidence.',
              ],
            ].map(([phase, act, out], i) => (
              <div key={phase} className={`grid grid-cols-3 gap-3 p-2.5 text-slate-700 ${i < 2 ? 'border-b border-slate-200' : ''} ${i % 2 ? 'bg-slate-50/60' : 'bg-white'}`}>
                <div className="font-semibold text-slate-900">{phase}</div>
                <div>{act}</div>
                <div>{out}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Sign-off */}
        <div className="pt-8 border-t-2 border-slate-900 text-xs text-slate-800">
          <span className="font-extrabold text-slate-900 uppercase tracking-wide">Review & sign-off</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center pt-10">
            {['Prepared by', 'Reviewed by', 'Approved by'].map((role) => (
              <div key={role} className="border-t border-slate-400 pt-2">
                <div className="font-bold text-slate-900">{role}</div>
                <div className="text-[10px] text-slate-500 mt-1">Name, designation & date</div>
              </div>
            ))}
          </div>
          <p className="mt-8 flex items-start gap-1.5 text-[11px] text-slate-500">
            <Info size={13} className="flex-shrink-0 mt-px" />
            Figures are generated from the latest automated scans on {issuedOn}. Automated testing detects a subset of WCAG
            failures; manual review with assistive technologies is recommended before formal conformance claims.
          </p>
        </div>
      </article>
    </div>
  );
};

const AssessmentCertificateModal = ({ onClose, target }: { onClose: () => void; target: ScanTarget }) => {
  const handlePrint = () => window.print();

  const passRate = target.lastScanPassRate ?? 0;
  const grade = gradeFor(passRate);
  const totalViolations = target.lastScanTotalViolations ?? 0;
  const criticalIssues = target.lastScanViolationsBySeverity?.critical ?? 0;
  const scanDate = target.lastScannedAt
    ? new Date(target.lastScannedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : '—';
  // Deterministic reference tied to the underlying scan record
  const certId = `AIQ-${(target.lastScanId || target.id).replace(/-/g, '').slice(0, 12).toUpperCase()}`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cert-title"
    >
      <div className="relative w-full max-w-4xl my-auto print:max-w-none print:m-0 print:p-0">
        <style>{`
          @media print {
            body * { visibility: hidden; }
            #certificate-content, #certificate-content * { visibility: visible; }
            #certificate-content { position: absolute; left: 0; top: 0; width: 100%; margin: 0; padding: 0; box-shadow: none; border: none; }
          }
        `}</style>

        <div className="flex items-center justify-between bg-white rounded-t-2xl px-6 py-4 print:hidden border-b border-slate-200">
          <h2 className="font-bold text-slate-900">Certificate preview</h2>
          <div className="flex gap-2">
            <button onClick={handlePrint} className="btn-primary btn-sm">
              <Printer size={15} /> Print / Save PDF
            </button>
            <button onClick={onClose} className="btn-ghost btn-sm" aria-label="Close certificate preview">
              <X size={16} />
            </button>
          </div>
        </div>

        <div id="certificate-content" className="bg-white p-6 sm:p-10 shadow-elevated rounded-b-2xl print:rounded-none">
          <div className="border-[10px] border-double border-amber-600/30 p-8 sm:p-12 relative bg-[#fffdf8]">
            <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'radial-gradient(#92400e 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>

            <div className="relative z-10 flex flex-col items-center text-center">
              <img src="/logo.png" alt="AccessIQ" className="h-9 object-contain mb-6" />
              <h1 id="cert-title" className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 mb-2 tracking-wide uppercase">
                Accessibility Assessment<br />Certificate
              </h1>
              <p className="text-sm text-slate-600 font-semibold mb-10 tracking-[0.2em] uppercase">
                WCAG 2.2 Level AA · GIGW 3.0
              </p>

              <p className="font-serif text-lg text-slate-800 leading-relaxed max-w-2xl mb-10">
                This certifies that an automated accessibility assessment was carried out on
                <strong className="text-2xl sm:text-3xl text-slate-900 block my-4">{target.siteName}</strong>
                <span className="block font-mono text-xs text-slate-500 -mt-2 mb-3">{target.url}</span>
                with the results recorded below.
              </p>

              <div className="w-32 h-32 rounded-full border-8 border-amber-500 flex items-center justify-center bg-white shadow-elevated relative mb-10">
                <div className="absolute inset-2 border border-amber-300 rounded-full"></div>
                <div className="flex flex-col items-center">
                  <span className="text-4xl font-black text-amber-600 leading-none">{grade}</span>
                  <span className="text-[10px] font-bold text-amber-800 uppercase tracking-widest mt-1">Grade</span>
                </div>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-6 w-full max-w-3xl mb-10">
                {[
                  ['Pass rate', `${passRate}%`],
                  ['Total issues', totalViolations],
                  ['Critical issues', criticalIssues],
                  ['Assessed on', scanDate],
                ].map(([k, v]) => (
                  <div key={String(k)} className="text-center">
                    <dt className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{k}</dt>
                    <dd className="text-xl font-bold text-slate-900 mt-1">{v}</dd>
                  </div>
                ))}
              </dl>

              <div className="w-full flex flex-col sm:flex-row justify-between items-center sm:items-end gap-6 pt-8 border-t-2 border-slate-200">
                <div className="text-left text-xs text-slate-500 font-mono space-y-0.5">
                  <div>Certificate ref: {certId}</div>
                  <div>Engine: axe-core via AccessIQ</div>
                </div>
                <div className="text-center">
                  <div className="w-48 border-b-2 border-slate-800 mb-2"></div>
                  <div className="font-serif font-bold text-slate-900">Authorised signatory</div>
                  <div className="text-xs text-slate-500 mt-1">Issued {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                </div>
              </div>

              <p className="mt-8 text-[10px] text-slate-500 max-w-xl">
                This certificate reflects an automated point-in-time assessment and is not a statutory conformance certification.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};
