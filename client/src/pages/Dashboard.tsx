import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../lib/sanitize-url';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  LabelList,
} from 'recharts';
import {
  Layout,
  CheckCircle,
  AlertTriangle,
  FileText,
  Activity,
  ArrowRight,
  BarChart3,
  PieChart as PieChartIcon,
  Eye,
  MousePointerClick,
  BookOpen,
  ShieldCheck,
  LucideIcon,
  Clock,
  Wrench,
  Globe,
  ShieldAlert,
  History,
} from 'lucide-react';
import { api, DashboardSummary, BenchmarkData } from '../services/api';
import { SummaryCard } from '../components/SummaryCard';
import { BenchmarkWidget } from '../components/BenchmarkWidget';
import { NewsletterSignup } from '../components/NewsletterSignup';
import { ProgressRing } from '../components/ProgressRing';
import { useLanguage } from '../context/LanguageContext';

const PILLAR_META: Record<
  string,
  {
    name: string;
    letter: string;
    icon: LucideIcon;
    gradientId: string;
    colors: [string, string];
    color: string;
    barClass: string;
    bgLight: string;
    borderLight: string;
    badgeBg: string;
    criteria: string;
    description: string;
  }
> = {
  Perceivable: {
    name: 'Perceivable',
    letter: 'P',
    icon: Eye,
    gradientId: 'gradient-Perceivable',
    colors: ['#3b82f6', '#2563eb'],
    color: '#2563eb',
    barClass: 'bg-blue-500',
    bgLight: 'bg-blue-50/90',
    borderLight: 'border-blue-300',
    badgeBg: 'bg-blue-100 text-blue-700 border border-blue-200/80',
    criteria: 'Contrast, Alt text, Captions',
    description: 'Information and UI components must be presentable to users in ways they can perceive.',
  },
  Operable: {
    name: 'Operable',
    letter: 'O',
    icon: MousePointerClick,
    gradientId: 'gradient-Operable',
    colors: ['#10b981', '#059669'],
    color: '#059669',
    barClass: 'bg-emerald-500',
    bgLight: 'bg-emerald-50/90',
    borderLight: 'border-emerald-300',
    badgeBg: 'bg-emerald-100 text-emerald-700 border border-emerald-200/80',
    criteria: 'Keyboard nav, Focus, Timing',
    description: 'UI components and navigation must be operable without mouse dependence or traps.',
  },
  Understandable: {
    name: 'Understandable',
    letter: 'U',
    icon: BookOpen,
    gradientId: 'gradient-Understandable',
    colors: ['#f59e0b', '#d97706'],
    color: '#d97706',
    barClass: 'bg-amber-500',
    bgLight: 'bg-amber-50/90',
    borderLight: 'border-amber-300',
    badgeBg: 'bg-amber-100 text-amber-700 border border-amber-200/80',
    criteria: 'Form labels, Language, Errors',
    description: 'Information and the operation of user interface must be understandable.',
  },
  Robust: {
    name: 'Robust',
    letter: 'R',
    icon: ShieldCheck,
    gradientId: 'gradient-Robust',
    colors: ['#8b5cf6', '#7c3aed'],
    color: '#7c3aed',
    barClass: 'bg-violet-500',
    bgLight: 'bg-violet-50/90',
    borderLight: 'border-violet-300',
    badgeBg: 'bg-violet-100 text-violet-700 border border-violet-200/80',
    criteria: 'HTML syntax, ARIA specs',
    description: 'Content must be robust enough that it can be interpreted reliably by assistive technologies.',
  },
};

const SITE_TYPE_LABELS: Record<string, string> = {
  'central-govt': 'Central',
  'state-govt': 'State',
  psu: 'PSU',
  municipal: 'Municipal',
  'international-benchmark': 'Global',
  'demo-page': 'Demo',
};

function formatDisplayUrl(rawUrl: string): string {
  if (rawUrl.startsWith('file://')) {
    const fileName = rawUrl.split('/').pop() || 'demo.html';
    return `demo-pages/${fileName}`;
  }
  return rawUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

function formatRelative(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hr${hrs === 1 ? '' : 's'} ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(iso).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
}

export const Dashboard: React.FC = () => {
  const { t } = useLanguage();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [benchmark, setBenchmark] = useState<BenchmarkData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chartView, setChartView] = useState<'bar' | 'donut'>('bar');
  const [activePrinciple, setActivePrinciple] = useState<string | null>(null);
  const [leaderboardFilter, setLeaderboardFilter] = useState<string>('all');

  const filteredRankings = useMemo(() => {
    if (!data?.siteRankings) return [];
    if (leaderboardFilter === 'all') return data.siteRankings;
    return data.siteRankings.filter((s) => s.siteType === leaderboardFilter);
  }, [data?.siteRankings, leaderboardFilter]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [summaryData, benchmarkData] = await Promise.all([
          api.fetchDashboardSummary(),
          api.fetchBenchmark()
        ]);
        setData(summaryData);
        setBenchmark(benchmarkData);
      } catch (err: unknown) {
        setError(getErrorMessage(err, 'Failed to load dashboard data'));
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-80 glass-card rounded-2xl bg-white/40"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 glass-card rounded-2xl bg-white/40"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="h-80 glass-card rounded-2xl bg-white/40"></div>
          <div className="h-80 glass-card rounded-2xl bg-white/40"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="glass-card p-6 rounded-2xl border-rose-300 bg-rose-50/70 text-rose-800 flex items-start gap-4">
          <AlertTriangle className="text-rose-500 mt-1 flex-shrink-0" size={24} />
          <div>
            <h3 className="text-base font-bold text-rose-900">Dashboard Unavailable</h3>
            <p className="mt-1 text-sm text-rose-700">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!data || data.totalSites === 0 || data.sitesScanned === 0) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <div className="glass-card p-10 rounded-3xl text-center max-w-lg shadow-2xl relative overflow-hidden">
          <div className="ambient-glow w-48 h-48 bg-primary-400 -top-10 -left-10 opacity-30"></div>
          <div className="w-16 h-16 rounded-2xl bg-primary-500/10 border border-primary-500/20 text-primary-600 flex items-center justify-center mx-auto mb-6">
            <Activity size={32} />
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-2">No Audits Recorded Yet</h2>
          <p className="text-slate-600 text-sm mb-8 leading-relaxed">
            Welcome to AccessIQ! Get started by scanning your first public portal or checking the remediation demo.
          </p>
          <Link
            to="/sites"
            className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-700 hover:to-indigo-700 shadow-lg shadow-primary-500/25 transition-all"
          >
            <span>Explore Monitored Sites</span>
            <ArrowRight size={16} className="ml-2" />
          </Link>
        </div>
      </div>
    );
  }

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const rankings = data.siteRankings || [];
  const severityTotals = rankings.reduce(
    (acc, r) => ({ critical: acc.critical + (r.criticalCount ?? 0), serious: acc.serious + (r.seriousCount ?? 0) }),
    { critical: 0, serious: 0 },
  );
  const sitesNeedingAttention = rankings.filter((r) => r.passRate < 70).length;
  const recentScans = [...rankings]
    .filter((r) => r.lastScannedAt)
    .sort((a, b) => new Date(b.lastScannedAt!).getTime() - new Date(a.lastScannedAt!).getTime());
  const lastScanAt = recentScans[0]?.lastScannedAt;
  const ratingLabel =
    data.overallPassRate >= 90 ? 'Exemplary' : data.overallPassRate >= 80 ? 'Strong' : data.overallPassRate >= 60 ? 'Needs improvement' : 'At risk';
  const leaderboardTabs = [
    { id: 'all', label: 'All' },
    ...Array.from(new Set(rankings.map((r) => r.siteType).filter((t): t is string => Boolean(t)))).map((t) => ({
      id: t,
      label: SITE_TYPE_LABELS[t] || t,
    })),
  ];

  const totalPrincipleViolations = data.violationsByPrinciple?.reduce((sum, p) => sum + p.value, 0) || 0;

  interface PrincipleTooltipProps {
    active?: boolean;
    payload?: Array<{ payload: { name: string; value: number; color: string } }>;
  }

  const PrincipleTooltip = ({ active, payload }: PrincipleTooltipProps) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      const meta = PILLAR_META[item.name];
      const pct = totalPrincipleViolations > 0 ? Math.round((item.value / totalPrincipleViolations) * 100) : 0;
      return (
        <div className="bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 text-white p-3.5 rounded-xl shadow-2xl min-w-[220px]">
          <div className="flex items-center gap-2 mb-2 pb-1.5 border-b border-slate-800">
            <span
              className="w-2.5 h-2.5 rounded-full shadow-xs"
              style={{ backgroundColor: meta?.color || item.color }}
            />
            <span className="font-bold text-sm text-slate-100">{item.name}</span>
            <span className="ml-auto font-mono text-[11px] font-bold text-slate-400">{pct}% share</span>
          </div>
          <div className="flex items-baseline gap-1.5 mb-1.5">
            <span className="text-2xl font-black text-white">{item.value}</span>
            <span className="text-xs text-slate-400 font-medium">violations detected</span>
          </div>
          <p className="text-[11px] text-slate-300 leading-snug">
            {meta?.criteria || 'WCAG Foundation Criterion'}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Data-driven Overview Hero */}
      <section
        aria-labelledby="overview-heading"
        className="relative overflow-hidden rounded-3xl bg-slate-950 text-white shadow-elevated animate-fade-up"
      >
        <div aria-hidden="true" className="absolute inset-0 bg-hero-grid opacity-[0.15]" />
        <div aria-hidden="true" className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-primary-600/30 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-32 right-0 w-96 h-96 rounded-full bg-emerald-500/15 blur-3xl" />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 sm:p-10">
          <div className="lg:col-span-7 flex flex-col justify-between gap-8">
            <div>
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-300">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                {greeting} · Compliance overview
              </p>
              <h1 id="overview-heading" className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.1]">
                Accessibility health across{' '}
                <span className="bg-gradient-to-r from-sky-300 to-emerald-300 bg-clip-text text-transparent">
                  {data.totalSites} {data.totalSites === 1 ? 'portal' : 'portals'}
                </span>
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-400 max-w-xl leading-relaxed">
                {data.sitesScanned} of {data.totalSites} portals audited against WCAG 2.2 AA.
                {lastScanAt && <> Most recent scan {formatRelative(lastScanAt)}.</>}
                {sitesNeedingAttention > 0 ? (
                  <> {sitesNeedingAttention} {sitesNeedingAttention === 1 ? 'portal needs' : 'portals need'} attention.</>
                ) : (
                  <> Every audited portal is above the 70% pass threshold.</>
                )}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link to="/remediations" className="btn bg-white text-slate-900 hover:bg-slate-100 shadow-btn-dark focus-visible:ring-white focus-visible:ring-offset-slate-950">
                <Wrench size={15} aria-hidden="true" /> Review remediations
              </Link>
              <Link to="/sites" className="btn bg-white/10 text-white ring-1 ring-white/15 hover:bg-white/15 focus-visible:ring-white focus-visible:ring-offset-slate-950">
                <Globe size={15} aria-hidden="true" /> Manage portals
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="h-full rounded-2xl bg-white/[0.04] ring-1 ring-white/10 backdrop-blur-sm p-5 sm:p-6 flex flex-col gap-5">
              <div className="flex items-center gap-5">
                <div className="relative flex-shrink-0">
                  <ProgressRing
                    value={data.overallPassRate}
                    size={112}
                    strokeWidth={10}
                    color={data.overallPassRate >= 80 ? '#34d399' : data.overallPassRate >= 60 ? '#fbbf24' : '#fb7185'}
                    backgroundColor="rgba(255,255,255,0.08)"
                    showLabel={false}
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-extrabold tabular-nums">{data.overallPassRate}%</span>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">pass rate</span>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Overall rating</p>
                  <p className="text-xl font-bold mt-0.5">{ratingLabel}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {data.trendDirection === 'improving'
                      ? 'Trending better since the previous scans'
                      : data.trendDirection === 'declining'
                      ? 'Regressions detected since previous scans'
                      : 'Holding steady since previous scans'}
                  </p>
                </div>
              </div>
              <dl className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Critical', value: severityTotals.critical, tone: 'text-rose-300' },
                  { label: 'Serious', value: severityTotals.serious, tone: 'text-orange-300' },
                  { label: 'At risk', value: sitesNeedingAttention, tone: 'text-amber-300' },
                ].map((m) => (
                  <div key={m.label} className="rounded-xl bg-white/[0.04] ring-1 ring-white/10 px-3 py-2.5">
                    <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{m.label}</dt>
                    <dd className={`text-xl font-extrabold tabular-nums ${m.tone}`}>{m.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <SummaryCard
          title={t('monitoredPortals')}
          value={data.totalSites}
          subtitle={t('monitoredPortalsSub')}
          icon={Layout}
          color="blue"
        />
        <SummaryCard
          title={t('avgViolations')}
          value={data.avgViolationsPerSite.toFixed(1)}
          subtitle="Across audited pages"
          icon={AlertTriangle}
          color={data.avgViolationsPerSite < 15 ? 'green' : 'red'}
          trend={data.trendDirection === 'improving' ? 'down' : data.trendDirection === 'declining' ? 'up' : 'stable'}
          trendTone={data.trendDirection === 'improving' ? 'positive' : data.trendDirection === 'declining' ? 'negative' : 'neutral'}
          trendValue={
            data.trendDirection === 'improving'
              ? t('improving')
              : data.trendDirection === 'declining'
              ? t('attentionNeeded')
              : 'Stable'
          }
        />
        <SummaryCard
          title={t('nationalPassRate')}
          value={`${data.overallPassRate}%`}
          subtitle={t('passRateSub')}
          icon={CheckCircle}
          color="green"
          trend={data.overallPassRate >= 80 ? 'up' : 'stable'}
          trendTone={data.overallPassRate >= 80 ? 'positive' : 'neutral'}
          trendValue={data.overallPassRate >= 80 ? 'Exemplary' : 'Moderate'}
        />
        <SummaryCard
          title={t('auditsCompleted')}
          value={`${data.sitesScanned} / ${data.totalSites}`}
          subtitle={t('auditsCompletedSub')}
          icon={FileText}
          color="purple"
        />
      </div>

      {/* Charts & Benchmarks Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Violations by WCAG Principle */}
        <div className="glass-card rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/70 flex items-center justify-center flex-shrink-0">
                  <BarChart3 size={17} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 leading-tight">{t('violationsByPrinciple')}</h2>
                  <p className="text-xs text-slate-500">{t('principleSub')}</p>
                </div>
              </div>

              {/* View Switcher Controls */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setChartView('bar')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    chartView === 'bar'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  aria-label="Show Bar Chart"
                  aria-pressed={chartView === 'bar'}
                >
                  <BarChart3 size={13} />
                  <span>{t('bars')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setChartView('donut')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    chartView === 'donut'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  aria-label="Show Distribution Ring"
                  aria-pressed={chartView === 'donut'}
                >
                  <PieChartIcon size={13} />
                  <span>{t('donut')}</span>
                </button>
              </div>
            </div>

            {/* Compact Insight Banner (balances visual density with Benchmark card) */}
            {(() => {
              const sorted = [...(data.violationsByPrinciple || [])].sort((a, b) => b.value - a.value);
              const topPillar = sorted[0];
              const topPct =
                topPillar && totalPrincipleViolations > 0
                  ? Math.round((topPillar.value / totalPrincipleViolations) * 100)
                  : 0;
              return (
                <div className="px-3.5 py-2.5 rounded-xl mb-4 bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-slate-900 text-white font-mono text-xs font-bold tabular-nums flex-shrink-0">
                      {totalPrincipleViolations}
                    </span>
                    <span className="text-xs text-slate-600 truncate">
                      {topPillar && topPillar.value > 0 ? (
                        <>
                          Primary focus: <strong className="text-slate-900">{topPillar.name}</strong> ({topPct}% of tracked rules)
                        </>
                      ) : (
                        'No WCAG principle violations detected'
                      )}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex-shrink-0">
                    WCAG 2.2 AA
                  </span>
                </div>
              );
            })()}

            {/* Chart Container */}
            <div className="h-60 relative">
              {chartView === 'bar' ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.violationsByPrinciple}
                    margin={{ top: 24, right: 8, left: -24, bottom: 4 }}
                    barCategoryGap="26%"
                    onMouseLeave={() => setActivePrinciple(null)}
                  >
                    <defs>
                      {Object.values(PILLAR_META).map((p) => (
                        <linearGradient key={p.gradientId} id={p.gradientId} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={p.colors[0]} stopOpacity={0.95} />
                          <stop offset="100%" stopColor={p.colors[1]} stopOpacity={0.85} />
                        </linearGradient>
                      ))}
                    </defs>
                    <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                      dy={6}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <RechartsTooltip
                      content={<PrincipleTooltip />}
                      cursor={{ fill: 'rgba(241, 245, 249, 0.7)', radius: 8 }}
                    />
                    <Bar
                      dataKey="value"
                      radius={[8, 8, 2, 2]}
                      maxBarSize={44}
                      background={{ fill: '#f8fafc', radius: 8 }}
                    >
                      {data.violationsByPrinciple.map((entry, index) => {
                        const meta = PILLAR_META[entry.name];
                        const isMuted = activePrinciple && activePrinciple !== entry.name;
                        return (
                          <Cell
                            key={`cell-${index}`}
                            fill={`url(#${meta?.gradientId || 'gradient-Perceivable'})`}
                            opacity={isMuted ? 0.3 : 1}
                            cursor="pointer"
                            onMouseEnter={() => setActivePrinciple(entry.name)}
                          />
                        );
                      })}
                      <LabelList
                        dataKey="value"
                        position="top"
                        fill="#0f172a"
                        fontSize={12}
                        fontWeight={700}
                        offset={8}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart onMouseLeave={() => setActivePrinciple(null)}>
                    <RechartsTooltip content={<PrincipleTooltip />} />
                    <Pie
                      data={data.violationsByPrinciple}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={92}
                      paddingAngle={3}
                      cornerRadius={6}
                    >
                      {data.violationsByPrinciple.map((entry, index) => {
                        const meta = PILLAR_META[entry.name];
                        const isMuted = activePrinciple && activePrinciple !== entry.name;
                        return (
                          <Cell
                            key={`slice-${index}`}
                            fill={meta?.color || entry.color}
                            opacity={isMuted ? 0.3 : 1}
                            stroke="#ffffff"
                            strokeWidth={2}
                            cursor="pointer"
                            onMouseEnter={() => setActivePrinciple(entry.name)}
                          />
                        );
                      })}
                    </Pie>
                    <text
                      x="50%"
                      y="46%"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="fill-slate-900 font-extrabold text-2xl tabular-nums"
                    >
                      {totalPrincipleViolations}
                    </text>
                    <text
                      x="50%"
                      y="58%"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="fill-slate-500 font-bold text-[10px] tracking-wider uppercase"
                    >
                      Total Issues
                    </text>
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* 2x2 POUR Pillar Breakdown Grid (generous room — zero text clipping) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-4 border-t border-slate-100">
            {data.violationsByPrinciple.map((principle) => {
              const meta = PILLAR_META[principle.name] || PILLAR_META.Perceivable;
              const isSelected = activePrinciple === principle.name;
              const pct = totalPrincipleViolations > 0 ? Math.round((principle.value / totalPrincipleViolations) * 100) : 0;

              return (
                <button
                  key={principle.name}
                  type="button"
                  onMouseEnter={() => setActivePrinciple(principle.name)}
                  onMouseLeave={() => setActivePrinciple(null)}
                  onClick={() => setActivePrinciple(isSelected ? null : principle.name)}
                  aria-label={`${principle.name}: ${principle.value} violations (${pct}%)`}
                  aria-pressed={isSelected}
                  className={`p-3 rounded-xl border text-left transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-primary-500 space-y-2 ${
                    isSelected
                      ? `${meta.bgLight} ${meta.borderLight} shadow-xs`
                      : 'bg-slate-50/70 border-slate-200/80 hover:bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${meta.badgeBg}`}
                      >
                        {meta.letter}
                      </span>
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {principle.name}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1.5 flex-shrink-0 tabular-nums">
                      <span className="text-sm font-extrabold text-slate-900">{principle.value}</span>
                      <span className="text-[11px] font-semibold text-slate-500 font-mono">{pct}%</span>
                    </div>
                  </div>

                  {/* Proportional Share Bar */}
                  <div className="w-full h-1.5 rounded-full bg-slate-200/70 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${meta.barClass}`}
                      style={{ width: `${Math.max(pct, principle.value > 0 ? 4 : 0)}%` }}
                    />
                  </div>

                  <p className="text-[11px] text-slate-500 font-medium leading-tight">
                    {meta.criteria}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Global Benchmark Widget */}
        {benchmark && (
          <BenchmarkWidget
            yourAverage={benchmark.yourAverage}
            govAverage={benchmark.govAverage}
            overallAverage={benchmark.overallAverage}
            pctLowContrastText={benchmark.pctLowContrastText}
            pctMissingAltText={benchmark.pctMissingAltText}
            pctEmptyLinks={benchmark.pctEmptyLinks}
            pctMissingFormLabels={benchmark.pctMissingFormLabels}
          />
        )}
      </div>

      {/* Top Portal Rankings / Status Card */}
      {data.siteRankings && data.siteRankings.length > 0 && (
        <div className="glass-card rounded-2xl p-6 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Compliance Leaderboard</h2>
              <p className="text-xs text-slate-500">Government portals ranked by accessibility health</p>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100/90 border border-slate-200">
              {leaderboardTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLeaderboardFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    leaderboardFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <Link
              to="/sites"
              className="inline-flex items-center text-xs font-bold text-primary-600 hover:text-primary-800 transition-colors"
            >
              View All ({data.totalSites}) <ArrowRight size={13} className="ml-1" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredRankings.slice(0, 6).map((site, i) => (
              <Link
                key={site.scanTargetId}
                to={`/sites/${site.scanTargetId}`}
                className="p-3.5 rounded-xl bg-white/60 hover:bg-white/90 border border-slate-200/80 hover:border-primary-400/80 shadow-sm transition-all duration-200 flex items-center justify-between group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-6 h-6 rounded-lg bg-slate-100 flex items-center justify-center text-xs font-black text-slate-600 group-hover:bg-primary-500 group-hover:text-white transition-colors flex-shrink-0">
                    {i + 1}
                  </div>
                  <div className="truncate">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900 truncate group-hover:text-primary-700 transition-colors">
                        {site.siteName}
                      </span>
                      {site.siteType && (
                        <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200/80 flex-shrink-0">
                          {SITE_TYPE_LABELS[site.siteType] || site.siteType.replace('-govt', '')}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono truncate">{formatDisplayUrl(site.url)}</div>
                    {site.lastScannedAt && (
                      <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Clock size={10} />
                        <span>{new Date(site.lastScannedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="text-right flex-shrink-0 ml-3">
                  <div className={`text-xs font-black ${site.totalViolations === 0 ? 'text-emerald-700' : 'text-slate-800'}`}>
                    {site.totalViolations} issues
                  </div>
                  <div className="text-[10px] font-bold text-slate-600">{site.passRate}% pass</div>
                  {(site.criticalCount ?? 0) > 0 && (
                    <span className="text-[9px] font-bold px-1 rounded bg-rose-100 text-rose-700 mt-0.5 inline-block">
                      {site.criticalCount} crit
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Recent Activity & Newsletter */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section aria-labelledby="recent-activity" className="surface p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 ring-1 ring-slate-200 flex items-center justify-center">
                <History size={17} aria-hidden="true" />
              </div>
              <div>
                <h2 id="recent-activity" className="section-title">Recent audit activity</h2>
                <p className="section-subtitle">Latest completed scans across monitored portals</p>
              </div>
            </div>
          </div>
          {recentScans.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No completed scans yet.</p>
          ) : (
            <ol className="relative border-l border-slate-200 ml-2 space-y-4">
              {recentScans.slice(0, 5).map((scan) => {
                const tone =
                  scan.passRate >= 80 ? 'bg-emerald-500' : scan.passRate >= 60 ? 'bg-amber-500' : 'bg-rose-500';
                return (
                  <li key={scan.scanTargetId} className="ml-5">
                    <span className={`absolute -left-[5px] mt-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-white ${tone}`} aria-hidden="true" />
                    <Link
                      to={`/sites/${scan.scanTargetId}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 -mx-3 hover:bg-slate-50 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{scan.siteName}</p>
                        <p className="text-xs text-slate-500">
                          {formatRelative(scan.lastScannedAt!)} · {scan.totalViolations} issues
                          {(scan.criticalCount ?? 0) > 0 && (
                            <span className="inline-flex items-center gap-1 ml-2 text-rose-700 font-semibold">
                              <ShieldAlert size={11} aria-hidden="true" /> {scan.criticalCount} critical
                            </span>
                          )}
                        </p>
                      </div>
                      <span className="text-sm font-bold tabular-nums text-slate-900">{scan.passRate}%</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <NewsletterSignup
          variant="card"
          source="dashboard"
          title="Stay ahead of compliance changes"
          description="Get the monthly Accessibility Brief: WCAG 2.2 updates, GIGW guidance, and remediation patterns drawn from real audits."
        />
      </div>
    </div>
  );
};

export default Dashboard;
