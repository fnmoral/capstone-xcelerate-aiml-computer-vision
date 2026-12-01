/**
 * The project documents, converted from the Word files in the repository's docs/ folder at
 * build time (scripts/build-docs.mjs) and served as static files under /docs-content/.
 */
export interface DocHeading {
  level: number;
  text: string;
  id: string;
}

export interface DocInfo {
  slug: string;
  title: string;
  summary: string;
  updated: string; // ISO date of the file's last commit
  minutes: number; // reading time
  headings: DocHeading[];
}

async function get(path: string): Promise<Response> {
  // no-cache: a new deploy shows the new version at once.
  const res = await fetch(path, { cache: 'no-cache', credentials: 'same-origin' });
  if (!res.ok) throw new Error(`Couldn't load the documentation (${res.status}).`);
  return res;
}

export async function loadDocs(): Promise<DocInfo[]> {
  const res = await get('/docs-content/index.json');
  return ((await res.json()) as { docs: DocInfo[] }).docs;
}

export async function loadDocHtml(slug: string): Promise<string> {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('Unknown document.');
  return (await get(`/docs-content/${slug}.html`)).text();
}
