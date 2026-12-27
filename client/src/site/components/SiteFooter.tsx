import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { NewsletterSignup } from '../../components/NewsletterSignup';
import { COMPANY_NAME, COMPANY_URL, CONTACT_EMAIL, PRIMARY_NAV, STANDARDS } from '../content';

export const SiteFooter: React.FC = () => {
  const year = new Date().getFullYear();
  return (
    <footer className="theme-navy navy-band relative text-ink" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">
        Site footer
      </h2>
      <div className="site-container pb-10 pt-section">
        <div className="site-grid gap-y-14">
          <div className="col-span-full lg:col-span-6">
            <p className="font-display text-display-m font-extrabold text-ink">
              An accessible web starts with <span className="text-gradient">knowing what’s broken.</span>
            </p>
          </div>
          <div className="col-span-full lg:col-span-5 lg:col-start-8">
            <NewsletterSignup
              variant="site"
              source="footer"
              title="The Accessibility Brief"
              description="One email a month: WCAG changes explained, and fix patterns drawn from real scans. Unsubscribe any time."
            />
          </div>
        </div>

        <div className="site-grid mt-20 gap-y-10 border-t border-veil/10 pt-10">
          <div className="col-span-full sm:col-span-4 lg:col-span-4">
            <img src="/logo-on-dark.png" alt="AccessIQ" width={855} height={174} loading="lazy" className="h-7 w-auto" />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-ink-2">
              Paste a link, find every accessibility issue, and fix it — WCAG 2.2 AA scanning with code-level guidance.
            </p>
          </div>

          <nav aria-label="Footer — site" className="col-span-2 lg:col-span-2 lg:col-start-7">
            <h3 className="font-mono text-meta uppercase text-ink-2">Site</h3>
            <ul className="mt-5 space-y-3 text-sm">
              {[{ to: '/', label: 'Home' }, ...PRIMARY_NAV, { to: '/accessibility', label: 'Accessibility statement' }].map(
                (item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="link-underline text-ink hover:text-ink">
                      {item.label}
                    </Link>
                  </li>
                ),
              )}
            </ul>
          </nav>

          <nav aria-label="Footer — standards" className="col-span-2 lg:col-span-2">
            <h3 className="font-mono text-meta uppercase text-ink-2">Standards</h3>
            <ul className="mt-5 space-y-3 text-sm">
              {STANDARDS.map((s) => (
                <li key={s.code}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1 text-ink hover:text-ink"
                  >
                    <span className="link-underline">{s.code}</span>
                    <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden="true" className="text-ink-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="col-span-full sm:col-span-4 lg:col-span-2">
            <h3 className="font-mono text-meta uppercase text-ink-2">Company</h3>
            <p className="mt-5 text-sm text-ink-2">
              Built by <span className="font-semibold text-ink">{COMPANY_NAME}</span>
            </p>
            <ul className="mt-3 space-y-3 text-sm">
              <li>
                <a
                  href={COMPANY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-1 text-ink hover:text-ink"
                >
                  <span className="link-underline">{COMPANY_URL.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
                  <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden="true" className="text-ink-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`} className="link-underline break-all text-ink hover:text-ink">
                  {CONTACT_EMAIL}
                </a>
              </li>
              <li>
                <Link to="/login" className="link-underline text-ink hover:text-ink">
                  Customer sign in
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t border-veil/10 pt-6 font-mono text-meta uppercase text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} AccessIQ · Built by {COMPANY_NAME}</p>
          <p>Designed to WCAG 2.2 AA</p>
        </div>
      </div>
    </footer>
  );
};
