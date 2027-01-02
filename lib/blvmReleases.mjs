/**
 * BLVM releases feed for the /blvm/releases/ page on btcdecoded.org.
 *
 * Reads the public GitHub Releases API for BTCDecoded/blvm at build time.
 * No token is read, sent or shipped. If the fetch fails, the committed
 * snapshot data/blvm-releases.snapshot.json is used instead.
 *
 * Each entry shows a real release note, in this order:
 * 1. Reviewed note from data/blvm-release-notes.json, keyed by tag.
 * 2. The change lines or text from the release's own GitHub release notes.
 * 3. The commits between the previous published release and this one, or the
 *    tag message.
 *
 * Packaging-only prereleases are skipped. Prereleases are labeled.
 */

export const REPO = "BTCDecoded/blvm";
export const ALL_RELEASES_URL = `https://github.com/${REPO}/releases`;

export const TEXT = {
  noDownload: "This release has no download files.",
  empty: "No BLVM releases are published on GitHub yet.",
  savedCopy: "Showing the saved copy of the release list.",
};

export const PLACEHOLDERS = [
  /no plain[- ]language/i,
  /summary has been written/i,
  /no changes that users will notice/i,
  /do(?:es)? not list a user-visible change/i,
  /no (?:release )?notes? (?:available|written|yet)/i,
  /\bplaceholder\b/i,
  /\blorem ipsum\b/i,
  /\bTBD\b/,
];

export function isPlaceholder(s) {
  return typeof s === "string" && PLACEHOLDERS.some((p) => p.test(s));
}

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

const CHANGE_SECTIONS = [
  "consensus",
  "breaking changes",
  "security",
  "features",
  "fixes",
];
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
    .filter(
      (x) =>
        !(
          x.section === "security" &&
          x.sub &&
          x.sub !== "commits classified as security"
        ),
    )
    .filter((x) => !/bump version to/i.test(x.text))
    .map((x) => noDashes(x.text));
}

/** Internal changes listed in the release notes. */
export function internalChanges(body) {
  return sections(body)
    .filter((x) => x.section === "internal")
    .map((x) => noDashes(x.text));
}

const PACKAGING =
  /\b(packag\w*|rpm|deb|\.deb|pkg\.tar|installer|nsis|appimage|zip|tarball|artifact\w*|ghcr image|checksum\w*)\b/i;

/**
 * A prerelease is packaging-only when its notes list at least one change and
 * every listed change (change sections and internal) is about packaging.
 */
export function isPackagingOnly(rel) {
  if (!isPrerelease(rel)) return false;
  const items = sections(rel.body).filter(
    (x) =>
      LIST_SECTIONS.includes(x.section) && !/bump version to/i.test(x.text),
  );
  if (!items.length) return false;
  const changes = items.filter((x) => CHANGE_SECTIONS.includes(x.section));
  if (!changes.length) return false;
  return items.every((x) => PACKAGING.test(x.text));
}

export function isPrerelease(rel) {
  return (
    rel.prerelease === true ||
    /-?(alpha|beta|rc)(\.|\d|$)/i.test(String(rel.tag_name || ""))
  );
}

/** Paramaribo (UTC-3, no DST) publication date, per the release-update template. */
export function formatDate(iso) {
  if (!iso) return "UNKNOWN";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "UNKNOWN";
  return new Date(d.getTime() - 3 * 3600 * 1000).toISOString().slice(0, 10);
}

const BOILERPLATE =
  /^(bitcoin commons blvm|blvm v?[0-9]|pre-release\.?$|verify `?sha256sums|release date:)/i;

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
    if (
      /^>/.test(line) ||
      /^previous tag:/i.test(line) ||
      /^differential_record_id:/i.test(line)
    )
      continue;
    cur.push(line);
  }
  if (cur.length) paras.push(cur.join(" "));
  return paras
    .map((p) => noDashes(stripMarkdown(p)))
    .filter((p) => p && !BOILERPLATE.test(p))
    .slice(0, 3);
}

function changesSectionText(body) {
  const m = /^##\s+Changes\s*$([\s\S]*?)(?=^##\s|(?![\s\S]))/im.exec(
    String(body || ""),
  );
  return m ? m[1].trim() : null;
}

function clean(s) {
  return noDashes(String(s || "").trim());
}

function cleanList(list) {
  return (Array.isArray(list) ? list : [])
    .filter((x) => typeof x === "string")
    .map(clean)
    .filter((x) => x && !isPlaceholder(x));
}

/** Change content from the release's own GitHub body. */
export function githubNote(body) {
  const listed = cleanList(listedChanges(body));
  if (listed.length) return { lines: listed, prose: false };

  const changes = changesSectionText(body);
  if (changes && /^see \[?commit history\]?/i.test(stripMarkdown(changes)))
    return { lines: [], prose: false };
  if (changes) {
    const lines = cleanList(
      changes
        .split(/\r?\n/)
        .map((l) => stripMarkdown(l.trim()))
        .filter((l) => l && !/^none\b/i.test(l)),
    );
    if (lines.length) return { lines, prose: false };
  }

  const structured =
    /^#{2,4}\s+(consensus|breaking changes|security|features|fixes)\s*$/im.test(
      String(body || ""),
    );
  if (structured) {
    const internal = cleanList(internalChanges(body));
    if (internal.length) return { lines: internal, prose: false };
  }

  const node = cleanList(
    sections(body)
      .filter((x) => x.section === "node")
      .map((x) => x.text),
  );
  if (node.length) return { lines: node, prose: false };

  const prose = cleanList(proseExcerpt(body)).filter(
    (p) =>
      !/^the signed checksums cover\b/i.test(p) && !/^pre-release\./i.test(p),
  );
  if (prose.length) return { lines: prose, prose: true };
  return { lines: [], prose: false };
}

export function reviewedNote(notes, tag) {
  const n =
    notes &&
    typeof notes === "object" &&
    Object.prototype.hasOwnProperty.call(notes, tag)
      ? notes[tag]
      : null;
  if (!n || typeof n !== "object" || Array.isArray(n)) return null;
  const note = typeof n.note === "string" ? clean(n.note) : "";
  if (!note || isPlaceholder(note)) return null;
  return { note, details: cleanList(n.details) };
}

function meaningfulTagMessage(message, tag) {
  const m = clean(
    String(message || "").split(/-----BEGIN (?:PGP |SSH )?SIGNATURE-----/)[0],
  );
  if (!m) return "";
  const one = m.replace(/\s+/g, " ");
  const bare = tag.replace(/^v/i, "").toLowerCase();
  const withoutPrefix = one
    .toLowerCase()
    .replace(/^(release|blvm)\s+/, "")
    .replace(/\.$/, "")
    .replace(/^v/, "");
  if (withoutPrefix === bare) return "";
  return isPlaceholder(one) ? "" : one;
}

function shortRef(ref) {
  return /^[0-9a-f]{40}$/i.test(String(ref || ""))
    ? String(ref).slice(0, 7)
    : String(ref || "");
}

function emptyContent(source) {
  return {
    note: null,
    source,
    lines: [],
    prose: false,
    sourceLabel: null,
    sourceUrl: null,
  };
}

export function historyNote(h, tag) {
  if (!h) return null;
  const repoUrl = "https://github.com/" + REPO;
  const commits = (Array.isArray(h.commits) ? h.commits : [])
    .map((c) => ({
      text: clean(c.message),
      url: c.sha ? repoUrl + "/commit/" + c.sha : null,
    }))
    .filter((c) => c.text && !isPlaceholder(c.text));
  if (commits.length) {
    return {
      ...emptyContent("commits"),
      lines: commits,
      sourceLabel: h.base
        ? "Commits from " + shortRef(h.base) + " to " + tag
        : "Commits",
      sourceUrl: h.base
        ? repoUrl +
          "/compare/" +
          encodeURIComponent(h.base) +
          "..." +
          encodeURIComponent(h.head || tag)
        : null,
    };
  }
  const tagMessage = meaningfulTagMessage(h.tagMessage, tag);
  if (tagMessage)
    return { ...emptyContent("tag"), note: tagMessage, prose: true };
  const tagged = clean(h.taggedCommit);
  if (tagged && !isPlaceholder(tagged)) {
    return {
      ...emptyContent("commits"),
      note:
        h.sameCommit && h.base
          ? tag + " points to the same commit as " + h.base + ": " + tagged
          : tagged,
      prose: true,
      sourceLabel: h.commit ? "Commit " + h.commit.slice(0, 7) : null,
      sourceUrl: h.commit ? repoUrl + "/commit/" + h.commit : null,
    };
  }
  return null;
}

function publishedReleases(releases) {
  return (Array.isArray(releases) ? releases : []).filter(
    (r) =>
      r &&
      r.draft !== true &&
      typeof r.tag_name === "string" &&
      r.tag_name.trim(),
  );
}

function byNewest(a, b) {
  return String(b.published_at || "").localeCompare(
    String(a.published_at || ""),
  );
}

export function buildEntries(releases, notes = {}, history = {}) {
  const published = publishedReleases(releases);
  const skipped = [];
  const entries = [];
  for (const r of published) {
    const tag = r.tag_name.trim();
    if (isPackagingOnly(r)) {
      skipped.push(tag);
      continue;
    }
    const reviewed = reviewedNote(notes, tag);
    let content = null;
    if (reviewed) {
      content = {
        ...emptyContent("reviewed"),
        note: reviewed.note,
        lines: reviewed.details.map((text) => ({ text, url: null })),
        prose: true,
      };
    } else {
      const gh = githubNote(r.body);
      if (gh.lines.length === 1) {
        content = {
          ...emptyContent("release"),
          note: gh.lines[0],
          prose: true,
        };
      } else if (gh.lines.length > 1) {
        content = {
          ...emptyContent("release"),
          lines: gh.lines.map((text) => ({ text, url: null })),
          prose: gh.prose,
        };
      } else {
        content = historyNote(history[tag], tag);
      }
    }
    if (!content) {
      // Never fill an entry with placeholder or invented text.
      console.warn("blvm-releases: no usable note for " + tag);
      content = emptyContent("missing");
    }
    const assets = Array.isArray(r.assets) ? r.assets : [];
    const notesUrl =
      r.html_url || ALL_RELEASES_URL + "/tag/" + encodeURIComponent(tag);
    entries.push({
      tag,
      prerelease: isPrerelease(r),
      publishedAt: r.published_at || null,
      date: formatDate(r.published_at),
      notesUrl,
      downloadUrl: notesUrl,
      hasDownloads: assets.length > 0,
      ...content,
    });
  }
  entries.sort((a, b) =>
    String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")),
  );
  return { entries, skipped, publishedCount: published.length };
}

async function getPublicJson(url) {
  const res = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error("GitHub API " + res.status);
  return res.json();
}

/** Public, unauthenticated commit comparison for a release not in the committed history. */
export async function fetchHistory(tag, base) {
  const api = "https://api.github.com/repos/" + REPO;
  const commits = [];
  let same = false;
  if (base) {
    for (let page = 1; page <= 5; page++) {
      const data = await getPublicJson(
        api +
          "/compare/" +
          encodeURIComponent(base) +
          "..." +
          encodeURIComponent(tag) +
          "?per_page=100&page=" +
          page,
      );
      const list = Array.isArray(data.commits) ? data.commits : [];
      if (page === 1 && data.status === "identical") same = true;
      for (const c of list) {
        if (Array.isArray(c.parents) && c.parents.length > 1) continue;
        commits.push({
          sha: c.sha,
          message: String(c.commit?.message || "").split(/\r?\n/)[0],
        });
      }
      if (list.length < 100) break;
    }
    commits.reverse();
  }
  let commit = null;
  let taggedCommit = "";
  let tagMessage = "";
  if (!commits.length) {
    const head = await getPublicJson(
      api + "/commits/" + encodeURIComponent(tag),
    );
    commit = head.sha || null;
    taggedCommit = String(head.commit?.message || "").split(/\r?\n/)[0];
    try {
      const ref = await getPublicJson(
        api + "/git/ref/tags/" + encodeURIComponent(tag),
      );
      if (ref.object?.type === "tag") {
        const t = await getPublicJson(api + "/git/tags/" + ref.object.sha);
        tagMessage = String(t.message || "");
      }
    } catch {
      // The tagged commit is still available when the tag annotation cannot be read.
    }
  }
  return {
    base: base || null,
    head: tag,
    commit,
    sameCommit: same,
    commits,
    taggedCommit,
    tagMessage,
  };
}

export async function loadHistory({
  releases,
  notes = {},
  saved = {},
  offline = false,
  fetchImpl = fetchHistory,
}) {
  const history = { ...(saved || {}) };
  if (offline) return history;
  const sorted = publishedReleases(releases).slice().sort(byNewest);
  for (let i = 0; i < sorted.length; i++) {
    const r = sorted[i];
    const tag = r.tag_name.trim();
    if (history[tag] || isPackagingOnly(r) || reviewedNote(notes, tag))
      continue;
    if (githubNote(r.body).lines.length) continue;
    let base = sorted[i + 1]?.tag_name.trim() || null;
    if (!base) {
      const m = /\/compare\/([0-9a-f]{7,40})\.\.\.[0-9a-f]{7,40}/i.exec(
        String(r.body || ""),
      );
      if (m) base = m[1];
    }
    try {
      history[tag] = await fetchImpl(tag, base);
    } catch (e) {
      console.warn(
        "blvm-releases: commit history fetch failed for " +
          tag +
          " (" +
          e.message +
          ")",
      );
      if (/GitHub API (403|429)/.test(String(e.message))) break;
    }
  }
  return history;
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
    const res = await fetch(
      `https://api.github.com/repos/${REPO}/releases?per_page=100&page=${page}`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
        signal: AbortSignal.timeout(15000),
      },
    );
    if (!res.ok) throw new Error(`GitHub API ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error("GitHub API returned a non-list");
    all.push(...data);
    if (data.length < 100) break;
  }
  return all;
}

export async function loadReleases({
  snapshot,
  fetchImpl = fetchReleases,
  offline = false,
}) {
  if (!offline) {
    try {
      const raw = await fetchImpl();
      if (Array.isArray(raw) && raw.length) return { raw, fromSnapshot: false };
    } catch (e) {
      console.warn(
        `blvm-releases: fetch failed (${e.message}); using committed snapshot`,
      );
    }
  }
  return { raw: (snapshot && snapshot.releases) || [], fromSnapshot: true };
}
