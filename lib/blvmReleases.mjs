/**
 * BLVM releases feed for the /blvm/releases/ page on btcdecoded.org.
 *
 * Adapted from the BLVM releases feed in BTCDecoded/commons-website at commit
 * 68f1a298debfd499c02d20f0dece256d71b97c70 (scripts/build-releases-page.mjs).
 *
 * Reads the public GitHub Releases API for BTCDecoded/blvm at build time.
 * No token is read, sent or shipped. If the fetch fails, the committed
 * snapshot data/blvm-releases.snapshot.json is used instead.
 *
 * Plain lines come only from data/blvm-release-summaries.json (written
 * summaries keyed by tag). Otherwise the entry uses the shared fallback text
 * from the release-update template and shows the changes listed in the notes,
 * word for word, as an optional excerpt. Nothing is invented.
 *
 * Rules applied:
 * - Packaging-only prereleases are skipped (Josh, 2027-01-01 23:02).
 * - Other releases with no user-visible change are listed compactly with the
 *   no-change text (site rule in the release-update template).
 * - Prereleases are labeled. A release candidate is never shown as stable.
 */

export const REPO = "BTCDecoded/blvm";
export const ALL_RELEASES_URL = `https://github.com/${REPO}/releases`;

export const TEXT = {
  noSummary:
    "No plain-language summary has been written for this release yet. The changes listed in its notes are below.",
  noSummaryNoList: "No plain-language summary has been written for this release yet.",
  noChange: "This release lists no changes that users will notice.",
  noDownload: "This release has no download files. The release notes list what changed.",
  empty: "No BLVM releases are published on GitHub yet.",
  savedCopy: "Showing the saved copy of the release list.",
};

export function noDashes(s) {
  return String(s).replace(/\s*[\u2014\u2013]\s*/g, ", ");
}

function stripMarkdown(s) {
  return s
    .replace(/^\s*[-*]\s+/, "")
    .replace(/\s*\(\[[0-9a-f]{7,40}\]\([^)]*\)\)\s*$/i, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*]/g, "")
    .trim();
}

const CHANGE_SECTIONS = ["consensus", "breaking changes", "security", "features", "fixes"];
const LIST_SECTIONS = [...CHANGE_SECTIONS, "internal"];

function sections(body) {
  const out = [];
  let section = null;
  let sub = null;
  for (const raw of String(body || "").split(/\r?\n/)) {
    const line = raw.trim();
    const h = /^(#{2,4})\s+(.*)$/.exec(line);
    if (h) {
      const name = h[2].trim().toLowerCase();
      if (h[1].length <= 3) {
        section = name;
        sub = null;
      } else {
        sub = name;
      }
      continue;
    }
    if (!section || !/^[-*]\s+/.test(line)) continue;
    const text = stripMarkdown(line);
    if (!text || /^none\b/i.test(text)) continue;
    out.push({ section, sub, text, raw: text });
  }
  return out;
}

/** Changes listed under the change sections of the notes, as written there. */
export function listedChanges(body) {
  return sections(body)
    .filter((x) => CHANGE_SECTIONS.includes(x.section))
    .filter((x) => !(x.section === "security" && x.sub && x.sub !== "commits classified as security"))
    .filter((x) => !/bump version to/i.test(x.text))
    .map((x) => noDashes(x.text));
}

/** Internal or packaging lines, for the collapsed list on compact entries. */
export function internalChanges(body) {
  return sections(body)
    .filter((x) => x.section === "internal")
    .map((x) => noDashes(x.text));
}

const PACKAGING = /\b(packag\w*|rpm|deb|\.deb|pkg\.tar|installer|nsis|appimage|zip|tarball|artifact\w*|ghcr image|checksum\w*)\b/i;

/**
 * A prerelease is packaging-only when its notes list at least one change and
 * every listed change (change sections and internal) is about packaging.
 */
export function isPackagingOnly(rel) {
  if (!isPrerelease(rel)) return false;
  const items = sections(rel.body).filter(
    (x) => LIST_SECTIONS.includes(x.section) && !/bump version to/i.test(x.text),
  );
  if (!items.length) return false;
  const changes = items.filter((x) => CHANGE_SECTIONS.includes(x.section));
  if (!changes.length) return false;
  return items.every((x) => PACKAGING.test(x.text));
}

export function isPrerelease(rel) {
  return rel.prerelease === true || /-?(alpha|beta|rc)(\.|\d|$)/i.test(String(rel.tag_name || ""));
}

/** Paramaribo (UTC-3, no DST) publication date, per the release-update template. */
export function formatDate(iso) {
  if (!iso) return "UNKNOWN";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "UNKNOWN";
  return new Date(d.getTime() - 3 * 3600 * 1000).toISOString().slice(0, 10);
}

const BOILERPLATE = /^(bitcoin commons blvm|blvm v?[0-9]|pre-release\.?$|verify `?sha256sums|release date:)/i;

/**
 * Older notes have no change sections. Take the opening prose paragraphs,
 * verbatim, and drop boilerplate (product title line, "Previous tag").
 */
export function proseExcerpt(body) {
  const paras = [];
  let cur = [];
  let seenHeading = false;
  for (const raw of String(body || "").split(/\r?\n/)) {
    const line = raw.trim();
    if (/^#{1,4}\s/.test(line)) {
      if (paras.length || cur.length || seenHeading) break;
      seenHeading = true;
      continue;
    }
    if (/^[-*]\s/.test(line) || /^```/.test(line) || /^\|/.test(line)) break;
    if (!line) {
      if (cur.length) paras.push(cur.join(" "));
      cur = [];
      continue;
    }
    if (/^>/.test(line) || /^previous tag:/i.test(line) || /^differential_record_id:/i.test(line)) continue;
    cur.push(line);
  }
  if (cur.length) paras.push(cur.join(" "));
  return paras
    .map((p) => noDashes(stripMarkdown(p)))
    .filter((p) => p && !BOILERPLATE.test(p))
    .slice(0, 3);
}

function changesSectionText(body) {
  const m = /^##\s+Changes\s*$([\s\S]*?)(?=^##\s|(?![\s\S]))/im.exec(String(body || ""));
  return m ? m[1].trim() : null;
}

export function buildEntries(releases, summaries = {}) {
  const overrides = summaries[REPO] || summaries || {};
  const published = (Array.isArray(releases) ? releases : []).filter(
    (r) => r && r.draft !== true && typeof r.tag_name === "string" && r.tag_name.trim(),
  );
  const skipped = [];
  const entries = [];
  for (const r of published) {
    const tag = r.tag_name.trim();
    if (isPackagingOnly(r)) {
      skipped.push(tag);
      continue;
    }
    const ov = overrides[tag];
    const ovText = typeof ov === "string" ? ov : ov && typeof ov.summary === "string" ? ov.summary : "";
    const summary = ovText.trim() ? noDashes(ovText.trim()) : null;
    const listed = listedChanges(r.body);
    const internal = internalChanges(r.body);
    const prose = listed.length ? [] : proseExcerpt(r.body);
    const hasStructuredSections = /^#{2,4}\s+(consensus|breaking changes|security|features|fixes)\s*$/im.test(
      String(r.body || ""),
    );
    const changesText = changesSectionText(r.body);
    const changesOnlyLinksHistory =
      changesText !== null && /^see \[?commit history\]?/i.test(stripMarkdown(changesText));
    const noVisibleChange = !summary && !listed.length && hasStructuredSections;
    let excerpt = listed.length ? listed : noVisibleChange ? [] : prose;
    if (!listed.length && changesOnlyLinksHistory) excerpt = [];
    // Notes that list no change and carry no prose still get the fallback line,
    // unless the structured sections say every change list is "None".
    const undescribed = !summary && !listed.length && !excerpt.length && !noVisibleChange;
    const assets = Array.isArray(r.assets) ? r.assets : [];
    const notesUrl = r.html_url || `${ALL_RELEASES_URL}/tag/${encodeURIComponent(tag)}`;
    entries.push({
      tag,
      prerelease: isPrerelease(r),
      publishedAt: r.published_at || null,
      date: formatDate(r.published_at),
      notesUrl,
      downloadUrl: notesUrl,
      hasDownloads: assets.length > 0,
      summary,
      listedChanges: listed,
      excerpt,
      internal: noVisibleChange ? internal : [],
      noVisibleChange,
      undescribed,
      compact: noVisibleChange,
    });
  }
  entries.sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")));
  return { entries, skipped, publishedCount: published.length };
}

export function statusLine(entries) {
  if (!entries.length) return TEXT.empty;
  const n = entries.length;
  const earliest = entries[entries.length - 1].date;
  const noun = n === 1 ? "BLVM release" : "BLVM releases";
  return `${n} ${noun} since ${earliest}.`;
}

export async function fetchReleases() {
  const all = [];
  for (let page = 1; page <= 5; page++) {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=100&page=${page}`, {
      headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`GitHub API ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error("GitHub API returned a non-list");
    all.push(...data);
    if (data.length < 100) break;
  }
  return all;
}

export async function loadReleases({ snapshot, fetchImpl = fetchReleases, offline = false }) {
  if (!offline) {
    try {
      const raw = await fetchImpl();
      if (Array.isArray(raw) && raw.length) return { raw, fromSnapshot: false };
    } catch (e) {
      console.warn(`blvm-releases: fetch failed (${e.message}); using committed snapshot`);
    }
  }
  return { raw: (snapshot && snapshot.releases) || [], fromSnapshot: true };
}
