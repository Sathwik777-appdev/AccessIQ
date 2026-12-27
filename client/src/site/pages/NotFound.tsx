import React from 'react';
import { Link } from 'react-router-dom';
import { ButtonLink } from '../components/ButtonLink';
import { PRIMARY_NAV } from '../content';
import { usePageMeta } from '../hooks/usePageMeta';

export const NotFound: React.FC = () => {
  usePageMeta('Page not found', 'The page you were looking for could not be found.');
  return (
    <section aria-labelledby="nf-title" className="site-container flex min-h-[70vh] flex-col justify-center py-section">
      <p className="font-mono text-meta uppercase text-verdict-fail">Error 404</p>
      <h1 id="nf-title" className="mt-8 max-w-4xl font-display text-display-xl font-extrabold text-ink">
        This page doesn’t exist.
      </h1>
      <p className="mt-8 max-w-measure text-lead text-ink-2">
        The link may be out of date, or the address mistyped. Here are some ways back in.
      </p>
      <div className="mt-12 flex flex-col gap-3 sm:flex-row">
        <ButtonLink to="/">Go to the homepage</ButtonLink>
      </div>
      <ul className="mt-14 flex flex-wrap gap-x-8 gap-y-3 border-t border-veil/10 pt-6">
        {PRIMARY_NAV.map((item) => (
          <li key={item.to}>
            <Link to={item.to} className="link-underline text-[0.9375rem] font-medium text-ink-2 hover:text-ink">
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default NotFound;
