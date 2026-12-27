import { useEffect } from 'react';

const SITE_NAME = 'AccessIQ';

// The title and description authored in index.html are the defaults (used by Home),
// captured once before any route changes them.
const DEFAULT_TITLE = typeof document !== 'undefined' ? document.title : SITE_NAME;
const DEFAULT_DESCRIPTION =
  typeof document !== 'undefined'
    ? document.querySelector<HTMLMetaElement>('meta[name="description"]')?.content ?? ''
    : '';

/** Sets a meaningful document title and meta description per route. Empty values fall back to index.html. */
export function usePageMeta(title: string, description = '') {
  useEffect(() => {
    document.title = title ? `${title} — ${SITE_NAME}` : DEFAULT_TITLE;
    let tag = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!tag) {
      tag = document.createElement('meta');
      tag.name = 'description';
      document.head.appendChild(tag);
    }
    tag.content = description || DEFAULT_DESCRIPTION;
  }, [title, description]);
}
