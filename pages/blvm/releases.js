import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import {
  ALL_RELEASES_URL,
  TEXT,
  buildEntries,
  loadHistory,
  loadReleases,
  statusLine,
} from "../../lib/blvmReleases.mjs";

function readJson(rel, fallback) {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), rel), "utf8"));
  } catch {
    return fallback;
  }
}

export async function getStaticProps() {
  const snapshot = readJson("data/blvm-releases.snapshot.json", {
    releases: [],
  });
  const notes = readJson("data/blvm-release-notes.json", {});
  const savedHistory = readJson("data/blvm-release-history.snapshot.json", {
    releases: {},
  });
  const offline = process.env.BLVM_RELEASES_OFFLINE === "1";
  const { raw, fromSnapshot } = await loadReleases({ snapshot, offline });
  const history = await loadHistory({
    releases: raw,
    notes,
    saved: savedHistory.releases || {},
    offline,
  });
  const { entries, skipped, publishedCount } = buildEntries(
    raw,
    notes,
    history,
  );
  return {
    props: {
      entries,
      skippedCount: skipped.length,
      publishedCount,
      fromSnapshot,
      status: statusLine(entries),
    },
  };
}

function NoteLines({ lines, prose }) {
  if (!lines.length) return null;
  if (prose) {
    return lines.map((l, i) => (
      <p className="blvm-rel-summary" key={i}>
        {l.text}
      </p>
    ));
  }
  return (
    <ul className="blvm-rel-changes">
      {lines.map((l, i) => (
        <li key={i}>{l.url ? <a href={l.url}>{l.text}</a> : l.text}</li>
      ))}
    </ul>
  );
}

function Entry({ e }) {
  const pre = e.prerelease ? (
    <span className="blvm-rel-badge">prerelease</span>
  ) : null;
  const head = (
    <div className="blvm-rel-head">
      <time className="blvm-rel-date" dateTime={e.publishedAt || undefined}>
        {e.date}
      </time>
      <span className="blvm-rel-sep" aria-hidden="true">
        |
      </span>
      <span className="blvm-rel-version">BLVM {e.tag}</span>
      {pre}
    </div>
  );
  const links = (
    <p className="blvm-rel-links">
      <a href={e.notesUrl}>
        Release notes<span className="visually-hidden"> for BLVM {e.tag}</span>
      </a>
      {e.hasDownloads ? (
        <a href={e.downloadUrl}>
          Download<span className="visually-hidden"> BLVM {e.tag}</span>
        </a>
      ) : (
        <span className="blvm-rel-nodl">{TEXT.noDownload}</span>
      )}
    </p>
  );

  const visible = e.source === "reviewed" ? [] : e.lines.slice(0, 4);
  const rest = e.source === "reviewed" ? e.lines : e.lines.slice(4);

  return (
    <li className="blvm-rel-item">
      {head}
      {e.note ? <p className="blvm-rel-summary">{e.note}</p> : null}
      <NoteLines lines={visible} prose={e.prose} />
      {rest.length ? (
        <details className="blvm-rel-excerpt">
          <summary>
            {e.source === "reviewed"
              ? "From the release notes"
              : "More changes"}
          </summary>
          <NoteLines
            lines={rest}
            prose={e.source === "reviewed" ? false : e.prose}
          />
        </details>
      ) : null}
      {e.sourceLabel && e.sourceUrl ? (
        <p className="blvm-rel-source">
          <a href={e.sourceUrl}>{e.sourceLabel}</a>
        </p>
      ) : null}
      {links}
    </li>
  );
}

export default function BlvmReleases({
  entries,
  skippedCount,
  fromSnapshot,
  status,
}) {
  const newest = entries[0];
  const newestStable = entries.find((e) => !e.prerelease);
  return (
    <section id="blvm-releases" className="section">
      <div className="container blvm-rel">
        <header className="page-head">
          <p className="page-kicker">The node</p>
          <h1>BLVM releases</h1>
          <p className="page-lede">
            Published BLVM releases from{" "}
            <a href={ALL_RELEASES_URL}>GitHub Releases</a>, newest first. Each
            entry links to its release notes and download files. Versions marked
            prerelease, including release candidates, are not stable releases.
          </p>
        </header>

        {entries.length ? (
          <>
            <p className="blvm-rel-status">
              {status}
              {newest ? (
                <>
                  {" "}
                  Newest listed: <strong>BLVM {newest.tag}</strong>
                  {newest.prerelease
                    ? " (prerelease, not a stable release)"
                    : ""}
                  .
                </>
              ) : null}
              {newestStable && newest && newestStable !== newest ? (
                <>
                  {" "}
                  Newest listed release not marked prerelease:{" "}
                  <strong>BLVM {newestStable.tag}</strong>.
                </>
              ) : null}
              {fromSnapshot ? <> {TEXT.savedCopy}</> : null}
            </p>
            {skippedCount ? (
              <p className="blvm-rel-note">
                {skippedCount === 1
                  ? "1 packaging-only prerelease is not listed here."
                  : `${skippedCount} packaging-only prereleases are not listed here.`}{" "}
                <a href={ALL_RELEASES_URL}>See all BLVM releases on GitHub</a>
              </p>
            ) : null}
            <ol className="blvm-rel-list">
              {entries.map((e) => (
                <Entry key={e.tag} e={e} />
              ))}
            </ol>
          </>
        ) : (
          <p className="blvm-rel-empty">
            {TEXT.empty} <a href={ALL_RELEASES_URL}>BLVM releases on GitHub</a>
          </p>
        )}

        <p className="blvm-rel-foot">
          <Link href="/install/">Install BLVM</Link>
        </p>
      </div>
    </section>
  );
}
