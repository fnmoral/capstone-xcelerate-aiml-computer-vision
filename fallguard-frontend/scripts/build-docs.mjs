// Converts the Word documents in the repository's docs/ folder into read-only HTML for the
// Documentation page. Runs before every dev start and build (package.json), so the app always
// shows the document versions of the commit it was built from.
//
// Output (git-ignored): public/docs-content/index.json, <slug>.html and media/<slug>-<n>.<ext>.
// nginx serves public/docs-content only to signed-in users (nginx.conf).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import mammoth from 'mammoth';

const FRONTEND = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = resolve(FRONTEND, '..');
const SRC = join(REPO, 'docs');
const OUT = join(FRONTEND, 'public', 'docs-content');

/** The documents shown, in this order. A missing file is skipped with a warning. */
const DOCS = [
  {
    slug: 'deployment-guide',
    file: 'FallGuard Vision - Deployment and Operator Guide.docx',
    title: 'Deployment and Operator Guide',
    summary: 'Install, run and maintain FallGuard, and what operators do when a fall happens.',
  },
  {
    slug: 'technical-documentation',
    file: 'FallGuard Vision - Technical Documentation.docx',
    title: 'Technical Documentation',
    summary: 'How FallGuard works: architecture, security, the fall detection model and its evaluation.',
  },
  {
    slug: 'project-vision',
    file: 'FallGuard Vision - Project Vision Document.docx',
    title: 'Project Vision',
    summary: 'The project vision: the problem, the users, the market and the plan.',
  },
];

// Word styles to HTML. Contents entries are dropped: the page builds its own from the headings.
const STYLE_MAP = [
  "p[style-name='Code Line'] => pre:separator('\\n')",
  "p[style-name='Caption'] => p.doc-caption:fresh",
  "p[style-name='caption'] => p.doc-caption:fresh",
  "p[style-name='Step Text'] => p.doc-step:fresh",
  "p[style-name='TOC Heading'] => !",
  "p[style-name='toc 1'] => !",
  "p[style-name='toc 2'] => !",
  "p[style-name='toc 3'] => !",
  "p[style-name='TOC 1'] => !",
  "p[style-name='TOC 2'] => !",
  "p[style-name='TOC 3'] => !",
  "p[style-name='TOC Entry'] => !",
];

const strip = (html) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();

const slugify = (text, used) => {
  let base = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
  let id = base;
  for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
  used.add(id);
  return id;
};

/** Last commit date of the file, else its modification time. */
function updatedAt(path) {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cI', '--', path], { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (out) return out;
  } catch { /* no git (e.g. a source zip) */ }
  return statSync(path).mtime.toISOString();
}

async function convert(doc) {
  const path = join(SRC, doc.file);
  let n = 0;
  const result = await mammoth.convertToHtml({ path }, {
    styleMap: STYLE_MAP,
    convertImage: mammoth.images.imgElement(async (image) => {
      const ext = (image.contentType.split('/')[1] || 'png').replace('jpeg', 'jpg').replace('svg+xml', 'svg');
      const name = `${doc.slug}-${++n}.${ext}`;
      writeFileSync(join(OUT, 'media', name), await image.read());
      return { src: `/docs-content/media/${name}` };
    }),
  });
  let html = result.value;

  // The cover page (logo, team, dates) is shown by the app itself: start at the first heading.
  const first = html.indexOf('<h1');
  if (first > 0) html = html.slice(first);

  html = html
    .replace(/<a id="[^"]*"><\/a>/g, '')                       // Word bookmarks
    .replace(/<p><a href="#_Toc[^"]*">[\s\S]*?<\/a><\/p>/g, '') // contents entries that slipped through
    .replace(/<p>\s*<\/p>/g, '')                               // empty paragraphs
    .replace(/<img /g, '<img loading="lazy" ')
    .replace(/ alt="([^"]*)"/g, (_, alt) => ` alt="${alt.replace(/\*\*/g, '')}"`)
    .replace(/<table>/g, '<div class="doc-table"><table>')
    .replace(/<\/table>/g, '</table></div>');

  // Ids on headings for the contents list.
  const used = new Set();
  const headings = [];
  html = html.replace(/<h([1-3])>([\s\S]*?)<\/h\1>/g, (_, level, inner) => {
    const text = strip(inner);
    const id = slugify(text, used);
    if (level !== '3') headings.push({ level: Number(level), text, id });
    return `<h${level} id="${id}">${inner}</h${level}>`;
  });

  // Drop images that were only on the cover.
  for (let i = 1; i <= n; i++) {
    for (const name of readdirSync(join(OUT, 'media')).filter((f) => f.startsWith(`${doc.slug}-${i}.`))) {
      if (!html.includes(`/docs-content/media/${name}"`)) rmSync(join(OUT, 'media', name));
    }
  }

  const words = strip(html).split(/\s+/).filter(Boolean).length;
  writeFileSync(join(OUT, `${doc.slug}.html`), html);
  return {
    slug: doc.slug, title: doc.title, summary: doc.summary,
    updated: updatedAt(path), minutes: Math.max(1, Math.round(words / 220)), headings,
  };
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'media'), { recursive: true });
const docs = [];
for (const doc of DOCS) {
  if (!existsSync(join(SRC, doc.file))) {
    console.warn(`docs: ${doc.file} not found in docs/, skipped`);
    continue;
  }
  try {
    docs.push(await convert(doc));
  } catch (e) {
    console.warn(`docs: could not convert ${doc.file}: ${e.message}`);
  }
}
writeFileSync(join(OUT, 'index.json'), JSON.stringify({ docs }, null, 2));
console.log(`docs: ${docs.length} document(s) converted to public/docs-content`);
