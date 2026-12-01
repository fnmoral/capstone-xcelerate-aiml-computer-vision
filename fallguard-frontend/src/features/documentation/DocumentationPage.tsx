import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { Icon } from '../../components/ui/Icon';
import { formatDate } from '../../lib/format';
import { loadDocs, type DocInfo } from './docs';
import './documentation.css';

/** Documentation: the project's documents, read-only, in the version of this release. */
export default function DocumentationPage() {
  const [docs, setDocs] = useState<DocInfo[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDocs().then(setDocs).catch((e: Error) => setError(e.message));
  }, []);

  return (
    <div className="docs">
      <PageHeader title="Documentation"
        description="How to set up and use FallGuard, how it works, and the project behind it. Each document matches this version of the app." />
      {error && <p className="notice notice--error" role="alert">{error}</p>}
      {!error && docs === null && <p className="muted">Loading…</p>}
      {docs && docs.length === 0 && (
        <EmptyState icon="book" title="No documents yet" body="Documents appear here once they're added to the project." />
      )}
      {docs && docs.length > 0 && (
        <ul className="docs__list">
          {docs.map((d) => (
            <li key={d.slug}>
              <Link to={`/documentation/${d.slug}`} className="card docs__card">
                <span className="docs__icon"><Icon name="book" size={22} /></span>
                <span className="docs__body">
                  <span className="docs__title">{d.title}</span>
                  <span className="docs__summary">{d.summary}</span>
                  <span className="docs__meta">Updated {formatDate(d.updated)} · {d.minutes} min read</span>
                </span>
                <span className="docs__go" aria-hidden="true"><Icon name="expand" size={18} /></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
