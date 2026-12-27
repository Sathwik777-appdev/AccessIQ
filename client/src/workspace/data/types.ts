/**
 * Workspace domain model. Shaped after what the scanning pipeline produces
 * (crawler → Playwright page render → axe-core results → WCAG mapping), so a live
 * adapter can map backend responses onto it without touching the UI.
 */
import type { Severity } from '../../site/lib/score';

export type { Severity };
export type Principle = 'Perceivable' | 'Operable' | 'Understandable' | 'Robust';
export type Standard = 'wcag21aa' | 'wcag22aa' | 'wcag22aaa';
export type WcagLevel = 'A' | 'AA' | 'AAA';

export const CATEGORIES = [
  'Images & media',
  'Colour & contrast',
  'Forms & controls',
  'Links & navigation',
  'Structure & semantics',
  'Keyboard & focus',
  'ARIA',
  'Page setup',
] as const;
export type IssueCategory = (typeof CATEGORIES)[number];

export interface ScanConfig {
  url: string;
  scope: 'page' | 'site';
  maxPages: number;
  maxDepth: number;
  standard: Standard;
  viewport: 'desktop' | 'mobile';
  includeBestPractices: boolean;
}

export interface WcagRef {
  criterion: string;
  name: string;
  level: WcagLevel;
  /** Slug of the W3C "Understanding" document. */
  slug: string;
  /** WCAG version the criterion was introduced in. */
  since: '2.0' | '2.1' | '2.2';
}

export interface Rule {
  /** axe-core rule id */
  id: string;
  title: string;
  summary: string;
  /** Who is affected and how. */
  impact: string;
  severity: Severity;
  /** null = axe best practice, not a WCAG requirement */
  principle: Principle | null;
  wcag: WcagRef[];
  category: IssueCategory;
  fix: string;
  before: string;
  after: string;
}

export interface Finding {
  id: string;
  ruleId: string;
  pageId: string;
  selector: string;
  html: string;
}

export interface PageResult {
  id: string;
  url: string;
  path: string;
  title: string;
  depth: number;
  loadMs: number;
  elementsTested: number;
}

export interface SiteScan {
  id: string;
  host: string;
  rootUrl: string;
  startedAt: string;
  durationMs: number;
  config: ScanConfig;
  pages: PageResult[];
  findings: Finding[];
  /** 'sample' data is generated for demonstration and is never presented as a real audit. */
  source: 'sample' | 'live';
}

export interface ScanListItem {
  id: string;
  host: string;
  rootUrl: string;
  startedAt: string;
  pageCount: number;
  findingCount: number;
  score: number;
  source: SiteScan['source'];
}

export type ScanPhase = 'queued' | 'discovering' | 'scanning' | 'complete' | 'failed' | 'cancelled';

export type ScanEvent =
  | { type: 'phase'; phase: ScanPhase }
  | { type: 'discovered'; url: string; path: string; depth: number }
  | { type: 'page-start'; url: string }
  | { type: 'page-done'; url: string; issues: number }
  /** A page couldn't be loaded or audited; the crawl carries on. */
  | { type: 'page-error'; url: string; message: string }
  | { type: 'complete'; scan: SiteScan }
  | { type: 'error'; message: string };
