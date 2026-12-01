import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { Icon } from '../../components/ui/Icon';
import { formatDate } from '../../lib/format';
import { env } from '../../config/env';
import { PROJECT } from '../../config/project';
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
      <h2 className="docs__section">Source code</h2>
      <a href={env.repoUrl} target="_blank" rel="noopener noreferrer" className="card docs__card docs__card--link">
        <span className="docs__icon"><Icon name="code" size={22} /></span>
        <span className="docs__body">
          <span className="docs__title">FallGuard Vision on GitHub</span>
          <span className="docs__summary">The project&apos;s code, setup guides and these documents. Opens in a new tab.</span>
          <span className="docs__meta">{env.repoUrl.replace(/^https?:\/\//, '')}</span>
        </span>
        <span className="docs__go" aria-hidden="true"><Icon name="external" size={18} /></span>
      </a>

      <h2 className="docs__section">About the project</h2>
      <div className="docs__about">
        <section className="card docs__info" aria-labelledby="docs-team">
          <span className="docs__icon"><Icon name="users" size={22} /></span>
          <div>
            <h3 id="docs-team" className="docs__title">Developed by Group 1</h3>
            <ul className="docs__names">
              {PROJECT.team.map((name) => <li key={name}>{name}</li>)}
            </ul>
            <p className="docs__meta">Advisor: <strong>{PROJECT.advisor}</strong></p>
            <p className="docs__meta">{PROJECT.course}</p>
          </div>
        </section>
        <section className="card docs__info" aria-labelledby="docs-event">
          <span className="docs__icon"><Icon name="calendar" size={22} /></span>
          <div>
            <h3 id="docs-event" className="docs__title">Showcased at {PROJECT.event.name}</h3>
            <p className="docs__when">{PROJECT.event.when}</p>
            <address className="docs__where">
              {PROJECT.event.where.map((line) => <span key={line}>{line}</span>)}
            </address>
            <a href={PROJECT.event.url} target="_blank" rel="noopener noreferrer" className="docs__event-link">
              Event page on Eventbrite <Icon name="external" size={14} />
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
