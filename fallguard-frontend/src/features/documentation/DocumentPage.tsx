import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { formatDate } from '../../lib/format';
import { loadDocHtml, loadDocs, type DocHeading, type DocInfo } from './docs';
import './documentation.css';

/** Contents list built from the document's headings; clicking scrolls (works with hash routing too). */
function Contents({ headings, active, onGo }: { headings: DocHeading[]; active: string; onGo: (id: string) => void }) {
  return (
    <ol className="doc-toc__list">
      {headings.map((h) => (
        <li key={h.id} className={`doc-toc__item doc-toc__item--l${h.level}`}>
          <button type="button" className={h.id === active ? 'is-active' : undefined}
            aria-current={h.id === active ? 'location' : undefined} onClick={() => onGo(h.id)}>{h.text}</button>
        </li>
      ))}
    </ol>
  );
}

/** One document, read-only. The HTML is generated at build time from the repository's own Word files. */
export default function DocumentPage() {
  const { slug = '' } = useParams();
  const [info, setInfo] = useState<DocInfo | null>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [active, setActive] = useState('');
  const article = useRef<HTMLDivElement>(null);
  const tocMobile = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    setInfo(null); setHtml(null); setError('');
    Promise.all([loadDocs(), loadDocHtml(slug)])
      .then(([docs, body]) => {
        const doc = docs.find((d) => d.slug === slug);
        if (!doc) throw new Error('This document is not available in this version.');
        setInfo(doc); setHtml(body);
      })
      .catch((e: Error) => setError(e.message));
  }, [slug]);

  // Highlight the section being read.
  useEffect(() => {
    const root = article.current;
    if (!root || !html) return;
    const targets = [...root.querySelectorAll<HTMLElement>('h1[id], h2[id]')];
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) seen.set(e.target.id, e.isIntersecting);
      const first = targets.find((t) => seen.get(t.id));
      if (first) setActive(first.id);
    }, { rootMargin: '0px 0px -70% 0px' });
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, [html]);

  const go = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    setActive(id);
    if (tocMobile.current) tocMobile.current.open = false;
  };

  return (
    <div className="doc">
      <Link to="/documentation" className="doc__back"><Icon name="back" size={16} /> All documents</Link>
      {error && <p className="notice notice--error" role="alert">{error}</p>}
      {!error && !info && <p className="muted">Loading…</p>}
      {info && html !== null && (
        <>
          <header className="doc__header">
            <h1 className="doc__title">{info.title}</h1>
            <p className="doc__meta">Updated {formatDate(info.updated)} · {info.minutes} min read</p>
          </header>
          <details className="card doc-toc doc-toc--mobile" ref={tocMobile}>
            <summary>Contents</summary>
            <Contents headings={info.headings} active={active} onGo={go} />
          </details>
          <div className="doc__layout">
            <nav className="doc-toc doc-toc--side" aria-label="Contents">
              <p className="doc-toc__heading">Contents</p>
              <Contents headings={info.headings} active={active} onGo={go} />
            </nav>
            {/* Trusted content: converted at build time from the repository's own documents. */}
            <article className="card doc__article" ref={article} dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        </>
      )}
    </div>
  );
}
