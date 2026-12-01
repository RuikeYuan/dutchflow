import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, "..");
const distDir = join(rootDir, "dist");

const SITE_URL = "https://dutchflow.banbar.online";
const TODAY = new Date().toISOString().slice(0, 10);

const frequencyWords = JSON.parse(readFileSync(join(rootDir, "src", "data", "frequencyWords.json"), "utf8"));
const wordIpa = JSON.parse(readFileSync(join(rootDir, "src", "data", "wordIpa.json"), "utf8"));

const frequencyBookWords = frequencyWords.filter((w) => w.list !== "Subtitles");
const subtitleBookWords = frequencyWords.filter((w) => w.list === "Subtitles");

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function appLink(view, slug) {
  return `/?view=${encodeURIComponent(view)}&lang=en&utm_source=seo&utm_medium=guide&utm_campaign=${encodeURIComponent(slug)}`;
}

const GUIDE_NAV = [
  {
    slug: "top-1000-dutch-words",
    title: "Top 1,000 Dutch Words",
    short: "Core + high-frequency corpus vocabulary with IPA and meanings",
    view: "browse"
  },
  {
    slug: "dutch-subtitle-words",
    title: "1,000 Everyday Dutch Subtitle Words",
    short: "Spoken film & TV vocabulary from OpenSubtitles",
    view: "subtitles"
  },
  {
    slug: "inburgering-vocabulary-list",
    title: "Inburgering A2–B1 Vocabulary List",
    short: "Core & spoken Dutch words for Inburgering and NT2 prep",
    view: "browse"
  },
  {
    slug: "dutch-a2-reading-practice",
    title: "Dutch A2–B1 Reading Practice",
    short: "Sample graded passages, reading strategy & daily Dutch news",
    view: "reading"
  },
  {
    slug: "dutch-de-het-guide",
    title: "Dutch de vs. het Guide",
    short: "Practical rules, suffix patterns & common de/het nouns",
    view: "grammar"
  },
  {
    slug: "dutch-word-order-guide",
    title: "Dutch Word Order (V2 & Inversion)",
    short: "Main clauses, Time-Manner-Place, and subordinate clauses",
    view: "grammar"
  },
  {
    slug: "dutch-separable-verbs-guide",
    title: "Dutch Separable Verbs Guide",
    short: "Rules for present, perfect (ge-) and 40 high-frequency verbs",
    view: "grammar"
  }
];

const SHARED_CSS = `
:root {
  --bg: #f7f4ec;
  --paper: #fffdf8;
  --ink: #1f2421;
  --muted: #5b635e;
  --line: #e4ded0;
  --teal: #0f766e;
  --teal-soft: #e6f4f1;
  --accent: #c2410c;
  --accent-soft: #ffedd5;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  background: var(--bg);
  color: var(--ink);
  line-height: 1.65;
}
a { color: var(--teal); text-decoration: none; }
a:hover { text-decoration: underline; }
.site-header {
  position: sticky;
  top: 0;
  z-index: 20;
  background: rgba(255, 253, 248, 0.95);
  border-bottom: 1px solid var(--line);
  backdrop-filter: blur(10px);
}
.wrap {
  max-width: 1020px;
  margin: 0 auto;
  padding: 0 20px;
}
.header-row {
  min-height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.brand {
  font-weight: 800;
  font-size: 1.05rem;
  color: var(--teal);
  letter-spacing: -0.01em;
}
.header-links {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 0.9rem;
  font-weight: 600;
}
.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--accent);
  color: #fff !important;
  padding: 9px 16px;
  border-radius: 8px;
  font-weight: 700;
  font-size: 0.9rem;
  text-decoration: none !important;
  box-shadow: 0 4px 12px rgba(194, 65, 12, 0.22);
}
.btn-primary:hover { filter: brightness(1.06); }
.btn-secondary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--paper);
  color: var(--ink) !important;
  border: 1px solid var(--line);
  padding: 9px 15px;
  border-radius: 8px;
  font-weight: 700;
  font-size: 0.9rem;
  text-decoration: none !important;
}
.btn-secondary:hover { border-color: var(--teal); }
main { padding: 36px 0 64px; }
.breadcrumb {
  font-size: 0.84rem;
  color: var(--muted);
  margin-bottom: 14px;
}
.hero {
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 28px 28px 24px;
  margin-bottom: 24px;
}
.eyebrow {
  display: inline-block;
  font-size: 0.78rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--teal);
  background: var(--teal-soft);
  padding: 3px 10px;
  border-radius: 999px;
  margin-bottom: 10px;
}
h1 {
  margin: 0 0 12px;
  font-size: clamp(1.65rem, 3.2vw, 2.3rem);
  line-height: 1.2;
  letter-spacing: -0.02em;
}
.lead {
  margin: 0 0 18px;
  color: var(--muted);
  font-size: 1.03rem;
}
.cta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}
.section {
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 24px 26px;
  margin-bottom: 22px;
}
h2 {
  margin: 0 0 12px;
  font-size: 1.32rem;
  letter-spacing: -0.01em;
}
h3 {
  margin: 18px 0 8px;
  font-size: 1.05rem;
}
p { margin: 0 0 12px; }
ul, ol { margin: 0 0 14px; padding-left: 22px; }
li { margin-bottom: 6px; }
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 14px;
}
.guide-card {
  display: grid;
  gap: 6px;
  padding: 16px 18px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: #fff;
  color: var(--ink);
  text-decoration: none;
}
.guide-card:hover {
  border-color: var(--teal);
  text-decoration: none;
}
.guide-card strong { font-size: 1rem; color: var(--ink); }
.guide-card span { font-size: 0.88rem; color: var(--muted); }
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin: 14px 0 16px;
}
.filter-input {
  flex: 1;
  min-width: 220px;
  padding: 9px 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
  font: inherit;
  font-size: 0.94rem;
  background: #fff;
}
.filter-count {
  font-size: 0.84rem;
  color: var(--muted);
  font-weight: 600;
}
.table-wrap { overflow-x: auto; }
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.92rem;
}
th, td {
  text-align: left;
  padding: 9px 10px;
  border-bottom: 1px solid var(--line);
  vertical-align: top;
}
th {
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--muted);
  background: #faf7f0;
}
.word-cell { font-weight: 700; color: var(--ink); }
.ipa-cell { font-family: "Segoe UI", Roboto, sans-serif; color: var(--muted); font-size: 0.86rem; white-space: nowrap; }
.pill {
  display: inline-block;
  font-size: 0.74rem;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--teal-soft);
  color: var(--teal);
  white-space: nowrap;
}
.pill.de { background: #e0f2fe; color: #075985; }
.pill.het { background: var(--accent-soft); color: var(--accent); }
.passage-box {
  border: 1px solid var(--line);
  border-radius: 10px;
  background: #fff;
  padding: 18px 20px;
  margin-bottom: 16px;
}
.passage-nl { font-size: 1.03rem; color: var(--ink); }
.passage-en { font-size: 0.92rem; color: var(--muted); margin-top: 8px; }
.example-row {
  background: #faf7f0;
  border-left: 3px solid var(--teal);
  padding: 10px 14px;
  border-radius: 0 8px 8px 0;
  margin-bottom: 10px;
  font-size: 0.94rem;
}
.cta-banner {
  background: linear-gradient(135deg, #0f766e 0%, #115e59 100%);
  color: #fff;
  border-radius: 14px;
  padding: 26px 28px;
  margin: 26px 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.cta-banner h2 { color: #fff; margin-bottom: 6px; font-size: 1.25rem; }
.cta-banner p { color: rgba(255,255,255,0.88); margin: 0; font-size: 0.94rem; max-width: 600px; }
.faq-item { border-bottom: 1px solid var(--line); padding: 12px 0; }
.faq-item:last-child { border-bottom: 0; }
.faq-item h3 { margin: 0 0 6px; font-size: 1rem; }
.faq-item p { margin: 0; color: var(--muted); font-size: 0.94rem; }
.site-footer {
  border-top: 1px solid var(--line);
  padding: 24px 0 40px;
  color: var(--muted);
  font-size: 0.85rem;
}
.footer-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 12px;
}
@media (max-width: 640px) {
  .hero, .section { padding: 18px; }
  .header-links a:not(.btn-primary) { display: none; }
}
`;

const TABLE_FILTER_SCRIPT = `
<script>
(function () {
  var input = document.getElementById("word-filter");
  var countEl = document.getElementById("filter-count");
  var tbody = document.getElementById("word-tbody");
  if (!input || !tbody) return;
  var rows = Array.prototype.slice.call(tbody.querySelectorAll("tr"));
  var total = rows.length;
  input.addEventListener("input", function () {
    var q = input.value.trim().toLowerCase();
    var shown = 0;
    for (var i = 0; i < rows.length; i++) {
      var text = rows[i].textContent.toLowerCase();
      var match = !q || text.indexOf(q) !== -1;
      rows[i].style.display = match ? "" : "none";
      if (match) shown++;
    }
    if (countEl) countEl.textContent = "Showing " + shown + " of " + total + " words";
  });
})();
</script>
`;

function renderFaqSection(faqs) {
  if (!faqs || !faqs.length) return "";
  return `
    <section class="section">
      <h2>Frequently Asked Questions</h2>
      ${faqs
        .map(
          (faq) => `
        <div class="faq-item">
          <h3>${escapeHtml(faq.q)}</h3>
          <p>${escapeHtml(faq.a)}</p>
        </div>`
        )
        .join("")}
    </section>`;
}

function renderRelatedGuides(currentSlug) {
  const others = GUIDE_NAV.filter((g) => g.slug !== currentSlug);
  return `
    <section class="section">
      <h2>More Free Dutch Learning Guides</h2>
      <div class="card-grid">
        ${others
          .map(
            (g) => `
          <a class="guide-card" href="/${g.slug}">
            <strong>${escapeHtml(g.title)}</strong>
            <span>${escapeHtml(g.short)}</span>
          </a>`
          )
          .join("")}
      </div>
    </section>`;
}

function renderPage({ slug, title, description, canonicalPath, bodyHtml, faqs = [], jsonLd = [], includeTableFilter = false }) {
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  const allJsonLd = [...jsonLd];

  if (faqs.length) {
    allJsonLd.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.a
        }
      }))
    });
  }

  const ldScripts = allJsonLd
    .map((schema) => `<script type="application/ld+json">${JSON.stringify(schema)}</script>`)
    .join("\n    ");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <meta property="og:type" content="article" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:site_name" content="Dutch Flow" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <style>${SHARED_CSS}</style>
    ${ldScripts}
  </head>
  <body>
    <header class="site-header">
      <div class="wrap header-row">
        <a class="brand" href="/">Dutch Flow</a>
        <nav class="header-links" aria-label="Primary navigation">
          <a href="/guides">All Guides</a>
          <a href="/top-1000-dutch-words">Top 1,000 Words</a>
          <a href="/dutch-subtitle-words">Subtitle Words</a>
          <a class="btn-primary" href="${escapeHtml(appLink("browse", slug || "guides"))}">Open Interactive App</a>
        </nav>
      </div>
    </header>
    <main>
      <div class="wrap">
        ${bodyHtml}
        ${renderFaqSection(faqs)}
        ${slug ? renderRelatedGuides(slug) : ""}
      </div>
    </main>
    <footer class="site-footer">
      <div class="wrap footer-row">
        <span>Dutch Flow — Corpus &amp; Subtitle Frequency Dutch Vocabulary Trainer</span>
        <span>
          <a href="/guides">Guides</a> ·
          <a href="/privacy.html">Privacy</a> ·
          <a href="/support.html">Support</a>
        </span>
      </div>
    </footer>
    ${includeTableFilter ? TABLE_FILTER_SCRIPT : ""}
  </body>
</html>`;
}

function renderWordTable(items, { showList = true, showPerMillion = false } = {}) {
  return `
    <div class="filter-bar">
      <input id="word-filter" class="filter-input" type="search" placeholder="Filter by Dutch word, English meaning, or part of speech..." aria-label="Filter word list" />
      <span id="filter-count" class="filter-count">Showing ${items.length} of ${items.length} words</span>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Dutch</th>
            <th>IPA</th>
            <th>POS</th>
            <th>English Meaning</th>
            ${showList ? "<th>Category</th>" : ""}
            ${showPerMillion ? "<th>Freq / 1M</th>" : ""}
          </tr>
        </thead>
        <tbody id="word-tbody">
          ${items
            .map(
              (w, idx) => `
            <tr>
              <td>${idx + 1}</td>
              <td class="word-cell">${escapeHtml(w.word)}</td>
              <td class="ipa-cell">${escapeHtml(wordIpa[w.sourceId] ?? "")}</td>
              <td>${escapeHtml(w.partOfSpeech)}</td>
              <td>${escapeHtml(w.translation)}</td>
              ${showList ? `<td><span class="pill">${escapeHtml(w.list)}</span></td>` : ""}
              ${showPerMillion ? `<td>${w.perMillion !== undefined ? w.perMillion.toFixed(1) : ""}</td>` : ""}
            </tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>`;
}

function writeSeoPage(relativePath, html) {
  const fullPath = join(distDir, relativePath);
  mkdirSync(dirname(fullPath), { recursive: true });
  writeFileSync(fullPath, html, "utf8");
}

// 1. Guides Hub (/guides)
function buildGuidesHub() {
  const html = renderPage({
    slug: "",
    title: "Free Dutch Learning Guides, Word Lists & Grammar | Dutch Flow",
    description:
      "Free Dutch frequency word lists (Top 1,000, OpenSubtitles everyday words, Inburgering A2–B1 vocabulary), A2–B1 reading practice, and concise Dutch grammar guides.",
    canonicalPath: "/guides",
    bodyHtml: `
      <div class="hero">
        <span class="eyebrow">Free Dutch Study Resources</span>
        <h1>Dutch Frequency Word Lists, Reading &amp; Grammar Guides</h1>
        <p class="lead">Browse searchable high-frequency Dutch word lists, everyday subtitle vocabulary, Inburgering prep lists, and practical grammar guides — built from real Dutch corpora.</p>
        <div class="cta-row">
          <a class="btn-primary" href="${escapeHtml(appLink("browse", "guides-hub"))}">Open Full 8,813-Word Trainer</a>
          <a class="btn-secondary" href="${escapeHtml(appLink("reading", "guides-hub"))}">Today’s A2–B1 Dutch News</a>
        </div>
      </div>
      <section class="section">
        <h2>All Guides &amp; Word Lists</h2>
        <div class="card-grid">
          ${GUIDE_NAV.map(
            (g) => `
            <a class="guide-card" href="/${g.slug}">
              <strong>${escapeHtml(g.title)}</strong>
              <span>${escapeHtml(g.short)}</span>
            </a>`
          ).join("")}
        </div>
      </section>`
  });
  writeSeoPage("guides/index.html", html);
}

// 2. Top 1,000 Dutch Words (/top-1000-dutch-words)
function buildTop1000Page() {
  const seen = new Set();
  const top1000 = [];
  // Prioritize Core (939), then highest-frequency General/Spoken/Fiction words to reach 1,000 unique words
  const ordered = [
    ...frequencyBookWords.filter((w) => w.list === "Core"),
    ...frequencyBookWords
      .filter((w) => w.list !== "Core")
      .sort((a, b) => (b.frequency ?? 0) - (a.frequency ?? 0))
  ];
  for (const w of ordered) {
    const key = w.word.toLowerCase().trim();
    if (seen.has(key)) continue;
    seen.add(key);
    top1000.push(w);
    if (top1000.length >= 1000) break;
  }

  const faqs = [
    {
      q: "How much Dutch can I understand with the 1,000 most common words?",
      a: "In everyday Dutch texts and conversations, the top 1,000 frequency words typically cover around 75% to 80% of all running words. Mastering them first gives you the core grammar words, verbs, and everyday nouns needed for A1–A2 comprehension."
    },
    {
      q: "Where does this Dutch frequency list come from?",
      a: "The list is based on a 290-million-word Dutch corpus spanning four genres: fiction, newspapers, spoken Dutch (CGN), and web text, ranked by how consistently each word appears across balanced text samples."
    },
    {
      q: "How should I study these 1,000 words effectively?",
      a: "Learn each noun together with its article (de or het), read the word inside a short sentence, listen to Dutch pronunciation, and review with spaced repetition instead of cramming once."
    }
  ];

  const html = renderPage({
    slug: "top-1000-dutch-words",
    title: "1,000 Most Common Dutch Words (With IPA & English Meaning) | Dutch Flow",
    description:
      "Searchable list of the 1,000 most common Dutch words ranked by real corpus frequency, with IPA pronunciation, part of speech, de/het articles, and English meanings.",
    canonicalPath: "/top-1000-dutch-words",
    includeTableFilter: true,
    faqs,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "DefinedTermSet",
        name: "1,000 Most Common Dutch Words",
        description: "High-frequency Dutch vocabulary ranked from a 290-million-word Dutch corpus.",
        inLanguage: "nl",
        url: `${SITE_URL}/top-1000-dutch-words`
      }
    ],
    bodyHtml: `
      <div class="breadcrumb"><a href="/">Home</a> / <a href="/guides">Guides</a> / Top 1,000 Dutch Words</div>
      <div class="hero">
        <span class="eyebrow">Corpus Frequency List · 1,000 Words</span>
        <h1>1,000 Most Common Dutch Words (with IPA &amp; English Meanings)</h1>
        <p class="lead">The highest-coverage Dutch words ranked from a 290-million-word corpus across spoken Dutch, fiction, newspapers, and web text. Includes IPA phonetic transcriptions, parts of speech, and <em>de/het</em> articles for nouns.</p>
        <div class="cta-row">
          <a class="btn-primary" href="${escapeHtml(appLink("browse", "top-1000-dutch-words"))}">Practice All 5,813 Words with Audio &amp; Flashcards</a>
          <a class="btn-secondary" href="/dutch-subtitle-words">See 1,000 Subtitle Words →</a>
        </div>
      </div>

      <section class="section">
        <h2>Why Learn Dutch by Word Frequency?</h2>
        <p>Standard beginner apps often spend weeks on low-frequency words while leaving out everyday connectors, modal verbs, and high-frequency nouns you hear constantly in the Netherlands. Studying the top 1,000 words first gives you the fastest path to reading simple news and following basic conversations.</p>
        ${renderWordTable(top1000, { showList: true })}
      </section>

      <div class="cta-banner">
        <div>
          <h2>Want Dutch audio, example sentences &amp; spaced repetition?</h2>
          <p>Browse all 5,813 frequency dictionary entries plus a separate 3,000-word OpenSubtitles wordbook free in Dutch Flow — with pronunciation audio, notebook flashcards, and daily A2–B1 reading.</p>
        </div>
        <a class="btn-primary" href="${escapeHtml(appLink("browse", "top-1000-dutch-words"))}">Open Interactive Wordbook</a>
      </div>`
  });

  writeSeoPage("top-1000-dutch-words/index.html", html);
}

// 3. Everyday Dutch Subtitle Words (/dutch-subtitle-words)
function buildSubtitleWordsPage() {
  const top1000Sub = subtitleBookWords.slice(0, 1000);
  const faqs = [
    {
      q: "How is a Dutch subtitle word list different from a textbook vocabulary list?",
      a: "Movie and TV subtitles reflect informal spoken Dutch, dialogue fillers, everyday verbs, and conversational expressions that rarely appear in newspaper corpora or formal A1 textbooks."
    },
    {
      q: "Do these words overlap with the main frequency dictionary?",
      a: "No. Words already included in the 5,813-entry Frequency Dictionary are filtered out, so every entry here adds new everyday vocabulary."
    },
    {
      q: "How is frequency measured on this list?",
      a: "Each word is lemmatized (inflected forms count toward their base lemma) and ranked by occurrences per million words in Dutch OpenSubtitles data."
    }
  ];

  const html = renderPage({
    slug: "dutch-subtitle-words",
    title: "1,000 Everyday Dutch Words from Movies & TV Subtitles | Dutch Flow",
    description:
      "Learn everyday conversational Dutch with 1,000 high-frequency words from Dutch movie and TV subtitles (OpenSubtitles), with IPA pronunciation, de/het articles, and English meanings.",
    canonicalPath: "/dutch-subtitle-words",
    includeTableFilter: true,
    faqs,
    bodyHtml: `
      <div class="breadcrumb"><a href="/">Home</a> / <a href="/guides">Guides</a> / Dutch Subtitle Words</div>
      <div class="hero">
        <span class="eyebrow">OpenSubtitles Spoken Corpus · 1,000 of 3,000 Words</span>
        <h1>1,000 Everyday Dutch Words from Movies &amp; TV Subtitles</h1>
        <p class="lead">Textbook Dutch and real spoken Dutch feel surprisingly different. This list ranks everyday conversational words from Dutch film and series subtitles — excluding words already covered by the main 5,813-word Frequency Dictionary.</p>
        <div class="cta-row">
          <a class="btn-primary" href="${escapeHtml(appLink("subtitles", "dutch-subtitle-words"))}">Browse All 3,000 Subtitle Words with Audio</a>
          <a class="btn-secondary" href="/top-1000-dutch-words">Start with Top 1,000 Core Words →</a>
        </div>
      </div>

      <section class="section">
        <h2>Searchable Dutch Subtitle Vocabulary (Top 1,000)</h2>
        <p>Inflected forms are grouped under their base lemma (for example, conjugated verbs count toward the infinitive), and part of speech, <em>de/het</em> gender, and English glosses have been reviewed for learners.</p>
        ${renderWordTable(top1000Sub, { showList: false, showPerMillion: true })}
      </section>

      <div class="cta-banner">
        <div>
          <h2>Explore the complete 3,000-word Subtitles Wordbook</h2>
          <p>Listen to Dutch pronunciation, flip cards Dutch↔English, save unknown words to your notebook, and practice them with spaced repetition.</p>
        </div>
        <a class="btn-primary" href="${escapeHtml(appLink("subtitles", "dutch-subtitle-words"))}">Open Subtitles Wordbook</a>
      </div>`
  });

  writeSeoPage("dutch-subtitle-words/index.html", html);
}

// 4. Inburgering Vocabulary List (/inburgering-vocabulary-list)
function buildInburgeringPage() {
  const coreWords = frequencyBookWords.filter((w) => w.list === "Core");
  const spokenWords = frequencyBookWords.filter((w) => w.list === "Spoken");
  const combined = [...coreWords, ...spokenWords];

  const faqs = [
    {
      q: "How many words do I need for the Dutch Inburgering A2 exam?",
      a: "For Inburgering A2 (Lezen, Luisteren, Schrijven, Spreken), learners typically need around 1,500 to 2,000 active and passive words. For B1 (NT2 Programma I), aim for roughly 3,000 to 4,500 words."
    },
    {
      q: "Why combine Core words with Spoken Dutch words for Inburgering?",
      a: "Core words give you the grammatical glue and universal vocabulary across all exam parts, while the Spoken list targets everyday dialogue words that show up constantly in Luisteren (listening) and Spreken (speaking)."
    },
    {
      q: "What else should I practice besides vocabulary for Inburgering?",
      a: "Pair daily vocabulary review with short A2–B1 reading passages, de/het gender patterns, Dutch V2 word order, and speaking short practical answers aloud."
    }
  ];

  const html = renderPage({
    slug: "inburgering-vocabulary-list",
    title: "Inburgering A2–B1 Dutch Vocabulary List (1,092 Core & Spoken Words) | Dutch Flow",
    description:
      "Essential Dutch vocabulary list for Inburgering A2 and NT2 B1 exams: 939 Core words + 153 Spoken Dutch words with IPA pronunciation, de/het articles, and English translations.",
    canonicalPath: "/inburgering-vocabulary-list",
    includeTableFilter: true,
    faqs,
    bodyHtml: `
      <div class="breadcrumb"><a href="/">Home</a> / <a href="/guides">Guides</a> / Inburgering Vocabulary List</div>
      <div class="hero">
        <span class="eyebrow">Inburgering A2 &amp; NT2 B1 Prep · 1,092 Words</span>
        <h1>Inburgering Dutch Vocabulary List: Core &amp; Spoken Essentials</h1>
        <p class="lead">Preparing for the Dutch civic integration exam (<em>Inburgeringsexamen</em> A2) or NT2 Programma I (B1)? Start with the 939 Core Dutch words and 153 high-frequency Spoken Dutch words below — complete with IPA pronunciation and <em>de/het</em> articles.</p>
        <div class="cta-row">
          <a class="btn-primary" href="${escapeHtml(appLink("browse", "inburgering-vocabulary-list"))}">Study with Spaced Repetition Flashcards</a>
          <a class="btn-secondary" href="/dutch-a2-reading-practice">Practice A2–B1 Reading →</a>
        </div>
      </div>

      <section class="section">
        <h2>Practical 4-Step Inburgering Study Plan</h2>
        <ol>
          <li><strong>Master the 939 Core words first:</strong> These appear across every single exam component (Lezen, Luisteren, Schrijven, Spreken).</li>
          <li><strong>Add the 153 Spoken Dutch words + Subtitle vocabulary:</strong> Essential for catching real everyday phrasing in the listening exam.</li>
          <li><strong>Read 2 short A2–B1 Dutch passages every day:</strong> Seeing high-frequency words inside real sentences builds reading speed far faster than flashcards alone.</li>
          <li><strong>Lock in key grammar patterns:</strong> Focus on <a href="/dutch-de-het-guide">de vs. het</a>, <a href="/dutch-word-order-guide">V2 inversion &amp; subordinate clauses</a>, and <a href="/dutch-separable-verbs-guide">separable verbs</a>.</li>
        </ol>
      </section>

      <section class="section">
        <h2>Complete Core (939) + Spoken (153) Word List</h2>
        ${renderWordTable(combined, { showList: true })}
      </section>

      <div class="cta-banner">
        <div>
          <h2>Turn this Inburgering list into daily active recall</h2>
          <p>Use Dutch Flow to save words you miss, play hands-free Dutch audio while commuting, and practice daily A2–B1 reading passages for free.</p>
        </div>
        <a class="btn-primary" href="${escapeHtml(appLink("browse", "inburgering-vocabulary-list"))}">Start Free Practice</a>
      </div>`
  });

  writeSeoPage("inburgering-vocabulary-list/index.html", html);
}

// 5. Dutch A2–B1 Reading Practice (/dutch-a2-reading-practice)
function buildA2ReadingPage() {
  const passages = [
    {
      topic: "Daily Life · Algemeen",
      title: "Meer mensen pakken de fiets naar het werk",
      nl: "Steeds meer mensen in Nederland kiezen voor de fiets als ze naar hun werk gaan. Vooral bij korte afstanden tot tien kilometer is de fiets vaak sneller dan de auto. Veel bedrijven geven hun werknemers nu een vergoeding voor een nieuwe fiets of een e-bike. Volgens onderzoekers is dat niet alleen goed voor de gezondheid, maar zorgt het ook voor minder drukte op de weg in de ochtendspits.",
      en: "More and more people in the Netherlands choose the bicycle when going to work. Especially for short distances up to ten kilometers, cycling is often faster than driving. Many companies now give employees an allowance for a new bicycle or an e-bike. According to researchers, this is not only good for health, but also reduces traffic congestion during the morning rush hour.",
      vocab: [
        ["steeds meer", "more and more"],
        ["de afstand", "distance"],
        ["de vergoeding", "allowance / reimbursement"],
        ["de gezondheid", "health"],
        ["de ochtendspits", "morning rush hour"]
      ]
    },
    {
      topic: "Society & Housing · Economie",
      title: "Boodschappen doen op de markt blijft populair",
      nl: "Hoewel veel mensen hun boodschappen snel in de supermarkt halen, blijft de wekelijkse markt op zaterdag erg druk. Bezoekers zeggen dat ze graag verse groenten, fruit en kaas kopen bij lokale verkopers. Bovendien kun je op de markt makkelijk een kort praatje maken met mensen uit de buurt. Voor veel gezinnen hoort een bezoek aan de markt gewoon bij het weekend.",
      en: "Although many people quickly grab their groceries at the supermarket, the weekly Saturday market remains very busy. Visitors say they like buying fresh vegetables, fruit, and cheese from local vendors. Moreover, it is easy to have a quick chat with neighbors at the market. For many families, a visit to the market is simply part of the weekend.",
      vocab: [
        ["hoewel", "although (triggers verb-final word order)"],
        ["boodschappen doen", "to do grocery shopping"],
        ["vers(e)", "fresh"],
        ["bovendien", "moreover / besides (triggers inversion)"],
        ["een praatje maken", "to have a chat"]
      ]
    },
    {
      topic: "Culture & Leisure · Cultuur",
      title: "Bibliotheken worden steeds vaker een ontmoetingsplek",
      nl: "Vroeger ging je vooral naar de bibliotheek om een boek te lenen. Tegenwoordig komen mensen er ook om te studeren, samen te werken of Nederlands te oefenen in een taalcafé. In veel steden organiseren bibliotheken gratis workshops en lezingen voor bewoners van alle leeftijden. Zo blijft de bibliotheek een open en rustige plek midden in de stad.",
      en: "In the past, you mainly went to the library to borrow a book. Nowadays, people also go there to study, work together, or practice Dutch in a language café. In many cities, libraries organize free workshops and lectures for residents of all ages. In this way, the library remains an open and quiet place right in the middle of the city.",
      vocab: [
        ["vroeger", "in the past / formerly"],
        ["lenen", "to borrow"],
        ["tegenwoordig", "nowadays"],
        ["het taalcafé", "language café"],
        ["de bewoner", "resident"]
      ]
    }
  ];

  const faqs = [
    {
      q: "What level should I be before starting Dutch A2–B1 reading?",
      a: "Once you recognize around 500–800 high-frequency Dutch words and basic present/perfect verb forms, short A2–B1 passages with click-to-lookup vocabulary are ideal for building reading fluency."
    },
    {
      q: "Should I translate every single word while reading Dutch?",
      a: "No. Read the short passage once from start to finish first to get the gist, then look up only the 3–5 words that block your understanding before checking the English translation."
    }
  ];

  const html = renderPage({
    slug: "dutch-a2-reading-practice",
    title: "Free Dutch A2–B1 Reading Practice (Passages, Vocab & Daily News) | Dutch Flow",
    description:
      "Practice Dutch A2–B1 reading with graded short Dutch passages, English translations, key vocabulary breakdowns, and free daily Dutch news readings updated every morning.",
    canonicalPath: "/dutch-a2-reading-practice",
    faqs,
    bodyHtml: `
      <div class="breadcrumb"><a href="/">Home</a> / <a href="/guides">Guides</a> / Dutch A2–B1 Reading Practice</div>
      <div class="hero">
        <span class="eyebrow">Graded Dutch Reading · A2–B1</span>
        <h1>Free Dutch A2–B1 Reading Practice</h1>
        <p class="lead">Bridging the gap from beginner exercises to real Dutch newspapers (like NOS or NU.nl) is tough. Practice with the short A2–B1 passages below, then open Dutch Flow for fresh daily Dutch reading passages across five news categories with clickable word lookup.</p>
        <div class="cta-row">
          <a class="btn-primary" href="${escapeHtml(appLink("reading", "dutch-a2-reading-practice"))}">Read Today’s Daily Dutch News (Free)</a>
          <a class="btn-secondary" href="/inburgering-vocabulary-list">Inburgering Vocabulary List →</a>
        </div>
      </div>

      <section class="section">
        <h2>3 Sample Dutch A2–B1 Reading Passages</h2>
        <p>Try reading the Dutch text aloud first before looking at the English translation and key vocabulary.</p>
        ${passages
          .map(
            (p) => `
          <article class="passage-box">
            <span class="pill">${escapeHtml(p.topic)}</span>
            <h3>${escapeHtml(p.title)}</h3>
            <p class="passage-nl">${escapeHtml(p.nl)}</p>
            <details>
              <summary style="cursor:pointer;font-weight:700;color:var(--teal);margin-bottom:8px;">Show English translation &amp; key vocabulary</summary>
              <p class="passage-en">${escapeHtml(p.en)}</p>
              <ul>
                ${p.vocab.map(([nl, en]) => `<li><strong>${escapeHtml(nl)}</strong> — ${escapeHtml(en)}</li>`).join("")}
              </ul>
            </details>
          </article>`
          )
          .join("")}
      </section>

      <section class="section">
        <h2>How to Get More Out of 10 Minutes of Daily Reading</h2>
        <ol>
          <li><strong>Read once without pausing:</strong> Focus on recognizing sentence structure and verbs rather than translating word by word.</li>
          <li><strong>Notice high-frequency connectors:</strong> Words like <em>hoewel</em> (although), <em>omdat</em> (because), <em>bovendien</em> (moreover), and <em>toch</em> (yet/still) carry the logic of the entire paragraph.</li>
          <li><strong>Shadow aloud:</strong> Reading 4–5 sentences aloud trains Dutch rhythm and pronunciation alongside reading comprehension.</li>
        </ol>
      </section>

      <div class="cta-banner">
        <div>
          <h2>Fresh Dutch A2–B1 passages updated daily</h2>
          <p>Open Dutch Flow’s Daily Reading tab for new passages across General, Culture, Tech, Sports, and Economy — with click-any-word dictionary lookup, audio playback, and grammar explanations.</p>
        </div>
        <a class="btn-primary" href="${escapeHtml(appLink("reading", "dutch-a2-reading-practice"))}">Open Daily Reading</a>
      </div>`
  });

  writeSeoPage("dutch-a2-reading-practice/index.html", html);
}

// 6. Dutch de vs. het Guide (/dutch-de-het-guide)
function buildDeHetGuidePage() {
  const seen = new Set();
  const sampleNouns = [];
  for (const w of frequencyBookWords) {
    if (w.partOfSpeech !== "noun") continue;
    const tr = w.translation.trim();
    const isDe = /^de(\([mf]\))?\s+/i.test(tr);
    const isHet = /^het\s+/i.test(tr);
    if (!isDe && !isHet) continue;
    const key = w.word.toLowerCase().trim();
    if (seen.has(key)) continue;
    seen.add(key);
    sampleNouns.push({
      word: w.word,
      article: isHet ? "het" : "de",
      meaning: tr.replace(/^(de(\([mf]\))?|het)\s+/i, ""),
      ipa: wordIpa[w.sourceId] ?? ""
    });
    if (sampleNouns.length >= 120) break;
  }

  const faqs = [
    {
      q: "Is there a quick rule for when to use de vs. het in Dutch?",
      a: "Roughly 70–75% of singular Dutch nouns take 'de', and ALL plural nouns take 'de'. All diminutives ending in -je/-tje/-pje/-etje take 'het', as do infinitives used as nouns (het eten, het werken) and most two-syllable nouns starting with be-, ge-, ver-, or ont-."
    },
    {
      q: "Why does de vs. het matter for adjectives?",
      a: "When an adjective stands before a singular indefinite 'het' noun (with 'een', 'geen', or no article), it does NOT get an -e ending: 'een groot huis' (a big house), versus 'het grote huis' and 'een grote stad'."
    }
  ];

  const html = renderPage({
    slug: "dutch-de-het-guide",
    title: "Dutch de vs. het Guide: Rules, Patterns & 120 Common Nouns | Dutch Flow",
    description:
      "Clear guide to Dutch definite articles (de vs. het): reliable suffix patterns, plural & diminutive rules, adjective inflection impact, and 120 high-frequency Dutch nouns with IPA.",
    canonicalPath: "/dutch-de-het-guide",
    includeTableFilter: true,
    faqs,
    bodyHtml: `
      <div class="breadcrumb"><a href="/">Home</a> / <a href="/guides">Guides</a> / Dutch de vs. het Guide</div>
      <div class="hero">
        <span class="eyebrow">Dutch Grammar Essentials</span>
        <h1>Dutch <em>de</em> vs. <em>het</em>: Practical Rules &amp; Common Nouns</h1>
        <p class="lead">Every Dutch noun has grammatical gender: common gender (<strong>de</strong>) or neuter gender (<strong>het</strong>). While some nouns must be memorized with their article, a handful of reliable patterns cover a huge share of everyday Dutch.</p>
        <div class="cta-row">
          <a class="btn-primary" href="${escapeHtml(appLink("grammar", "dutch-de-het-guide"))}">Open Interactive Dutch Grammar Mind-Map</a>
          <a class="btn-secondary" href="/dutch-word-order-guide">Next: Dutch Word Order →</a>
        </div>
      </div>

      <section class="section">
        <h2>Reliable Rules for <em>het</em> (Neuter Nouns)</h2>
        <ul>
          <li><strong>All diminutives</strong> ending in <code>-je, -tje, -pje, -etje, -kje</code>: <em>het huisje, het kopje, het meisje</em>.</li>
          <li><strong>Infinitives used as nouns</strong>: <em>het eten</em> (food/eating), <em>het werken</em>, <em>het leven</em>.</li>
          <li><strong>Languages, metals, sports &amp; compass directions</strong>: <em>het Nederlands, het goud, het voetbal, het noorden</em>.</li>
          <li><strong>Nouns ending in</strong> <code>-isme, -ment, -sel, -um</code>: <em>het toerisme, het moment, het raadsel, het museum</em>.</li>
          <li><strong>Two-syllable nouns starting with</strong> <code>be-, ge-, ver-, ont-</code> (mostly): <em>het begin, het gevoel, het verhaal, het ontbijt</em>.</li>
        </ul>

        <h2>Reliable Rules for <em>de</em> (Common Nouns)</h2>
        <ul>
          <li><strong>All plural nouns — 100% of them</strong>: <em>het huis → de huizen</em>, <em>het kind → de kinderen</em>.</li>
          <li><strong>People and professions</strong> (except diminutives like <em>het meisje</em>): <em>de man, de vrouw, de docent, de arts</em>.</li>
          <li><strong>Nouns ending in</strong> <code>-heid, -ing, -teit, -tie, -ie, -ij, -schap, -uur</code>: <em>de waarheid, de vergadering, de universiteit, de situatie, de bakkerij, de cultuur</em>.</li>
          <li><strong>Compound nouns always follow the LAST word</strong>: <em>het huis</em> + <em>de deur</em> → <strong>de</strong> huisdeur; <em>de trein</em> + <em>het station</em> → <strong>het</strong> treinstation.</li>
        </ul>
      </section>

      <section class="section">
        <h2>120 High-Frequency Dutch Nouns with <em>de / het</em></h2>
        <div class="filter-bar">
          <input id="word-filter" class="filter-input" type="search" placeholder="Filter by noun, de/het, or English meaning..." aria-label="Filter nouns" />
          <span id="filter-count" class="filter-count">Showing ${sampleNouns.length} of ${sampleNouns.length} words</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Article</th><th>Noun</th><th>IPA</th><th>English Meaning</th></tr>
            </thead>
            <tbody id="word-tbody">
              ${sampleNouns
                .map(
                  (n) => `
                <tr>
                  <td><span class="pill ${n.article}">${n.article}</span></td>
                  <td class="word-cell">${escapeHtml(n.word)}</td>
                  <td class="ipa-cell">${escapeHtml(n.ipa)}</td>
                  <td>${escapeHtml(n.meaning)}</td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </section>

      <div class="cta-banner">
        <div>
          <h2>Explore the full Dutch Grammar Guide &amp; 8,813-word trainer</h2>
          <p>Every noun in Dutch Flow displays its <em>de/het</em> article alongside IPA pronunciation, example sentences, and spaced repetition flashcards.</p>
        </div>
        <a class="btn-primary" href="${escapeHtml(appLink("grammar", "dutch-de-het-guide"))}">Open Grammar Guide</a>
      </div>`
  });

  writeSeoPage("dutch-de-het-guide/index.html", html);
}

// 7. Dutch Word Order Guide (/dutch-word-order-guide)
function buildWordOrderGuidePage() {
  const faqs = [
    {
      q: "What is the V2 rule in Dutch?",
      a: "In a standard Dutch declarative main clause, the conjugated (finite) verb MUST occupy the second grammatical slot — not necessarily the second word. If a time or place phrase comes first, the subject moves right behind the verb (inversion)."
    },
    {
      q: "Which Dutch conjunctions send the verb to the end of the clause?",
      a: "Subordinating conjunctions such as omdat (because), dat (that), als (if/when), toen (when, past), hoewel (although), terwijl (while), and voordat/nadat send the conjugated verb to the end. Coordinating conjunctions (en, maar, of, want, dus) do NOT change word order."
    }
  ];

  const html = renderPage({
    slug: "dutch-word-order-guide",
    title: "Dutch Word Order Explained: V2, Inversion & Subordinate Clauses | Dutch Flow",
    description:
      "Master Dutch sentence structure quickly: the V2 verb-second rule, subject-verb inversion, Time-Manner-Place order, modal/perfect verb brackets, and subordinate clauses (omdat, dat, als).",
    canonicalPath: "/dutch-word-order-guide",
    faqs,
    bodyHtml: `
      <div class="breadcrumb"><a href="/">Home</a> / <a href="/guides">Guides</a> / Dutch Word Order Guide</div>
      <div class="hero">
        <span class="eyebrow">Dutch Syntax · A1–B1</span>
        <h1>Dutch Word Order Explained: V2, Inversion &amp; Subordinate Clauses</h1>
        <p class="lead">Dutch word order feels tricky at first, especially for English speakers, but it follows four consistent patterns. Once you internalize them, both reading speed and speaking accuracy jump dramatically.</p>
        <div class="cta-row">
          <a class="btn-primary" href="${escapeHtml(appLink("grammar", "dutch-word-order-guide"))}">Open Full Interactive Grammar Guide</a>
          <a class="btn-secondary" href="/dutch-separable-verbs-guide">Next: Separable Verbs →</a>
        </div>
      </div>

      <section class="section">
        <h2>1. The V2 Rule (Finite Verb Always in Position 2)</h2>
        <p>In a normal Dutch statement, the conjugated verb always sits in the <strong>second slot</strong>. If you start with anything other than the subject (like a time expression), the subject swaps places behind the verb — this is called <strong>inversion</strong>.</p>
        <div class="example-row"><strong>Normal:</strong> Ik <strong>ga</strong> morgen naar Amsterdam. <em>(I am going to Amsterdam tomorrow.)</em></div>
        <div class="example-row"><strong>Inversion:</strong> Morgen <strong>ga</strong> ik naar Amsterdam. <em>(Tomorrow I am going to Amsterdam — NOT “Morgen ik ga”.)</em></div>
        <p><strong>Tip:</strong> In inversion with <em>jij / je</em> directly after the verb, the verb drops its <code>-t</code>: <em>jij werkt → morgen werk jij</em>.</p>

        <h2>2. Time – Manner – Place (TMP)</h2>
        <p>When a sentence has multiple adverbial phrases, Dutch strongly prefers the order <strong>Time → Manner → Place</strong>:</p>
        <div class="example-row">Ik reis <strong>elke dag</strong> (Time) <strong>met de trein</strong> (Manner) <strong>naar mijn werk</strong> (Place).</div>

        <h2>3. The Verb Bracket (Modal Verbs &amp; Perfect Tense)</h2>
        <p>When there are two verbs in a main clause, the conjugated verb stays in position 2 and the second verb (infinitive or past participle) goes all the way to the <strong>end of the clause</strong>:</p>
        <div class="example-row"><strong>Modal:</strong> Ik <strong>wil</strong> vandaag een nieuw boek <strong>lezen</strong>.</div>
        <div class="example-row"><strong>Perfect:</strong> Zij <strong>heeft</strong> gisteren een lange brief <strong>geschreven</strong>.</div>

        <h2>4. Subordinate Clauses (Verb Moves to the End)</h2>
        <p>After subordinating conjunctions like <code>omdat, dat, als, toen, hoewel, terwijl, voordat, nadat</code>, all verbs move to the end of the clause:</p>
        <div class="example-row">Ik blijf thuis, <strong>omdat</strong> ik vandaag hard <strong>moet werken</strong>.</div>
        <p>Contrast this with coordinating conjunctions (<code>en, maar, of, want, dus</code>), which keep normal V2 order:</p>
        <div class="example-row">Ik blijf thuis, <strong>want</strong> ik <strong>moet</strong> vandaag hard werken.</div>
      </section>

      <div class="cta-banner">
        <div>
          <h2>See real Dutch grammar inside daily A2–B1 reading</h2>
          <p>Read short daily Dutch passages in Dutch Flow, click any word for instant lookup, and toggle sentence-by-sentence grammar breakdowns.</p>
        </div>
        <a class="btn-primary" href="${escapeHtml(appLink("reading", "dutch-word-order-guide"))}">Try Daily Reading Free</a>
      </div>`
  });

  writeSeoPage("dutch-word-order-guide/index.html", html);
}

// 8. Dutch Separable Verbs Guide (/dutch-separable-verbs-guide)
function buildSeparableVerbsPage() {
  const curatedSeparable = [
    ["opstaan", "op", "staan", "to get up", "Ik sta elke dag om zeven uur op."],
    ["aankomen", "aan", "komen", "to arrive", "De trein komt om tien uur aan."],
    ["meenemen", "mee", "nemen", "to take along", "Neem je een paraplu mee?"],
    ["uitgaan", "uit", "gaan", "to go out", "We gaan vanavond samen uit."],
    ["afspreken", "af", "spreken", "to make an appointment / agree", "Zullen we vrijdag afspreken?"],
    ["opbellen", "op", "bellen", "to call (by phone)", "Ik bel je later op."],
    ["opruimen", "op", "ruimen", "to tidy up", "Hij ruimt zijn kamer op."],
    ["aanzetten", "aan", "zetten", "to turn on", "Zet de lamp even aan."],
    ["uitzetten", "uit", "zetten", "to turn off", "Vergeet niet de tv uit te zetten."],
    ["invullen", "in", "vullen", "to fill in (a form)", "Vul eerst dit formulier in."],
    ["aanbieden", "aan", "bieden", "to offer", "Zij biedt haar hulp aan."],
    ["opnemen", "op", "nemen", "to record / pick up / withdraw", "Hij neemt de telefoon niet op."],
    ["voorstellen", "voor", "stellen", "to introduce / propose", "Mag ik me even voorstellen?"],
    ["afsluiten", "af", "sluiten", "to close / finish / lock", "We sluiten de vergadering af."],
    ["doorgaan", "door", "gaan", "to continue / go ahead", "De les gaat gewoon door."],
    ["terugkomen", "terug", "komen", "to come back", "Wanneer kom je terug?"],
    ["meedoen", "mee", "doen", "to participate / join in", "Doe je morgen ook mee?"],
    ["opzoeken", "op", "zoeken", "to look up / visit", "Ik zoek dat woord even op."],
    ["uitzoeken", "uit", "zoeken", "to figure out / pick out", "We zoeken het samen uit."],
    ["aantrekken", "aan", "trekken", "to put on (clothes)", "Trek je warme jas aan."],
    ["uittrekken", "uit", "trekken", "to take off (clothes)", "Trek je schoenen maar uit."],
    ["opgeven", "op", "geven", "to give up / register", "Geef niet te snel op!"],
    ["afmaken", "af", "maken", "to finish / complete", "Ik maak mijn huiswerk af."],
    ["toevoegen", "toe", "voegen", "to add", "Voeg nog een beetje zout toe."],
    ["ophalen", "op", "halen", "to pick up / collect", "Ik haal je op het station op."],
    ["opschrijven", "op", "schrijven", "to write down", "Schrijf het adres even op."],
    ["uitspreken", "uit", "spreken", "to pronounce", "Hoe spreek je dit woord uit?"],
    ["opletten", "op", "letten", "to pay attention", "Let goed op in het verkeer."],
    ["uitvoeren", "uit", "voeren", "to carry out / execute", "Ze voeren het plan uit."],
    ["bijdragen", "bij", "dragen", "to contribute", "Iedereen draagt iets bij."],
    ["optreden", "op", "treden", "to perform / take action", "De band treedt zaterdag op."],
    ["opzetten", "op", "zetten", "to set up / put on", "Zij zet een nieuw project op."],
    ["toepassen", "toe", "passen", "to apply (a rule)", "Je past deze regel meteen toe."],
    ["doorgeven", "door", "geven", "to pass on", "Kun je het zout doorgeven?"],
    ["bijhouden", "bij", "houden", "to keep up with / track", "Ik houd mijn woordenlijst bij."],
    ["wegbrengen", "weg", "brengen", "to take away / drop off", "Hij brengt de kinderen weg."]
  ];

  const wordByText = new Map(frequencyWords.map((w) => [w.word.toLowerCase().trim(), w]));

  const faqs = [
    {
      q: "How do I know if a Dutch verb is separable?",
      a: "Separable verbs put spoken stress on the prefix (OP-staan, AAN-komen, MEE-nemen). Inseparable prefixes like be-, er-, ge-, her-, ont-, and ver- are unstressed and NEVER split."
    },
    {
      q: "Where does ge- go in the past participle of a separable verb?",
      a: "The ge- goes right BETWEEN the separable prefix and the verb stem: opbellen → opgebeld, meenemen → meegenomen, aankomen → aangekomen."
    }
  ];

  const html = renderPage({
    slug: "dutch-separable-verbs-guide",
    title: "Dutch Separable Verbs (Scheidbare Werkwoorden): Rules & 36 Common Verbs | Dutch Flow",
    description:
      "Learn how Dutch separable verbs work in present tense, perfect tense (ge- placement), modal verbs, and subordinate clauses — plus 36 high-frequency examples with IPA.",
    canonicalPath: "/dutch-separable-verbs-guide",
    includeTableFilter: true,
    faqs,
    bodyHtml: `
      <div class="breadcrumb"><a href="/">Home</a> / <a href="/guides">Guides</a> / Dutch Separable Verbs</div>
      <div class="hero">
        <span class="eyebrow">Dutch Verbs · A1–B1</span>
        <h1>Dutch Separable Verbs (<em>Scheidbare Werkwoorden</em>)</h1>
        <p class="lead">Separable verbs like <em>opstaan</em>, <em>meenemen</em>, and <em>afspreken</em> are everywhere in spoken Dutch. Their prefix splits off to the end of the main clause — and <code>ge-</code> slips right in the middle in the perfect tense.</p>
        <div class="cta-row">
          <a class="btn-primary" href="${escapeHtml(appLink("grammar", "dutch-separable-verbs-guide"))}">Open Interactive Grammar Guide</a>
          <a class="btn-secondary" href="/dutch-subtitle-words">Browse Everyday Subtitle Words →</a>
        </div>
      </div>

      <section class="section">
        <h2>The 4 Rules of Dutch Separable Verbs</h2>
        <div class="example-row"><strong>1. Present / Simple Past (main clause):</strong> Prefix splits to the very end → <em>Ik <strong>bel</strong> je vanavond <strong>op</strong>.</em></div>
        <div class="example-row"><strong>2. With a modal verb (kunnen, moeten, willen):</strong> Stays together at the end → <em>Ik wil je vanavond <strong>opbellen</strong>.</em></div>
        <div class="example-row"><strong>3. Perfect tense (hebben/zijn + participle):</strong> <code>ge-</code> goes between prefix and stem → <em>Ik heb je gisteren <strong>opgebeld</strong>.</em></div>
        <div class="example-row"><strong>4. Subordinate clause (omdat, dat, als):</strong> Rejoins at the end → <em>...omdat ik je vanavond <strong>opbel</strong>.</em></div>
      </section>

      <section class="section">
        <h2>36 High-Frequency Dutch Separable Verbs</h2>
        <div class="filter-bar">
          <input id="word-filter" class="filter-input" type="search" placeholder="Filter by verb, prefix, or English meaning..." aria-label="Filter separable verbs" />
          <span id="filter-count" class="filter-count">Showing ${curatedSeparable.length} of ${curatedSeparable.length} verbs</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Verb</th><th>Split</th><th>IPA</th><th>Meaning</th><th>Example Sentence</th></tr>
            </thead>
            <tbody id="word-tbody">
              ${curatedSeparable
                .map(([verb, prefix, stem, meaning, example]) => {
                  const found = wordByText.get(verb);
                  const ipa = found ? wordIpa[found.sourceId] ?? "" : "";
                  return `
                    <tr>
                      <td class="word-cell">${escapeHtml(verb)}</td>
                      <td><span class="pill">${escapeHtml(prefix)} + ${escapeHtml(stem)}</span></td>
                      <td class="ipa-cell">${escapeHtml(ipa)}</td>
                      <td>${escapeHtml(meaning)}</td>
                      <td>${escapeHtml(example)}</td>
                    </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </section>

      <div class="cta-banner">
        <div>
          <h2>Practice Dutch verbs in real context</h2>
          <p>Look up any verb in Dutch Flow’s 8,813-word frequency and subtitle wordbooks, listen to native Dutch TTS audio, and practice recalling them with spaced repetition.</p>
        </div>
        <a class="btn-primary" href="${escapeHtml(appLink("browse", "dutch-separable-verbs-guide"))}">Open Dutch Flow Free</a>
      </div>`
  });

  writeSeoPage("dutch-separable-verbs-guide/index.html", html);
}

// 9. Sitemap & robots.txt
function buildSitemapAndRobots() {
  const urls = [
    { path: "/", priority: "1.0", changefreq: "daily" },
    { path: "/guides", priority: "0.9", changefreq: "weekly" },
    ...GUIDE_NAV.map((g) => ({
      path: `/${g.slug}`,
      priority: g.slug === "dutch-a2-reading-practice" ? "0.9" : "0.85",
      changefreq: g.slug === "dutch-a2-reading-practice" ? "daily" : "monthly"
    }))
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${SITE_URL}${u.path}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;

  const robots = `User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${SITE_URL}/sitemap.xml
`;

  writeFileSync(join(distDir, "sitemap.xml"), sitemap, "utf8");
  writeFileSync(join(distDir, "robots.txt"), robots, "utf8");
}

buildGuidesHub();
buildTop1000Page();
buildSubtitleWordsPage();
buildInburgeringPage();
buildA2ReadingPage();
buildDeHetGuidePage();
buildWordOrderGuidePage();
buildSeparableVerbsPage();
buildSitemapAndRobots();

console.log(`Generated ${GUIDE_NAV.length + 1} static SEO pages, sitemap.xml, and robots.txt in dist/.`);
