import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  TEXT,
  PLACEHOLDERS,
  buildEntries,
  historyNote,
  loadHistory,
  isPackagingOnly,
  loadReleases,
  noDashes,
  statusLine,
} from "../lib/blvmReleases.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const snapshot = JSON.parse(
  fs.readFileSync(path.join(ROOT, "data/blvm-releases.snapshot.json"), "utf8"),
);
const notes = JSON.parse(
  fs.readFileSync(path.join(ROOT, "data/blvm-release-notes.json"), "utf8"),
);
const history = JSON.parse(
  fs.readFileSync(
    path.join(ROOT, "data/blvm-release-history.snapshot.json"),
    "utf8",
  ),
).releases;

const structured = (fixes, internal = "- None in this range.") => `## [x]

### Consensus

- None in this range.

### Breaking changes

- None in this range.

### Security

- None in this range.

### Features

- None in this range.

### Fixes

${fixes}

### Internal

${internal}
`;

test("the committed snapshot builds entries and skips the packaging-only prerelease", () => {
  const { entries, skipped, publishedCount } = buildEntries(
    snapshot.releases,
    notes,
    history,
  );
  assert.equal(publishedCount, 100);
  assert.deepEqual(skipped, ["v0.3.0-rc.18"]);
  assert.equal(entries.length, 99);
  assert.ok(!entries.some((e) => e.tag === "v0.3.0-rc.18"));
});

test("release candidates and betas are labeled prerelease", () => {
  const { entries } = buildEntries(snapshot.releases, notes, history);
  assert.equal(entries[0].tag, "v0.3.0-rc.15");
  assert.equal(entries[0].prerelease, true);
  for (const e of entries) {
    if (/-(rc|beta)\./.test(e.tag)) assert.equal(e.prerelease, true, e.tag);
  }
  const stable = entries.find((e) => !e.prerelease);
  assert.equal(stable.tag, "v0.1.81");
});

test("a packaging fix alone makes a prerelease packaging-only, a feature does not", () => {
  assert.equal(
    isPackagingOnly({
      tag_name: "v1.0.0-rc.2",
      prerelease: true,
      body: structured(
        "- fix(release): package the x86_64 rpm for hyphenated rc versions",
      ),
    }),
    true,
  );
  assert.equal(
    isPackagingOnly({
      tag_name: "v1.0.0-rc.3",
      prerelease: true,
      body: structured(
        "- feat(pq): add CLI flags\n- fix(release): ship installable packages",
      ),
    }),
    false,
  );
  assert.equal(
    isPackagingOnly({
      tag_name: "v1.0.0",
      prerelease: false,
      body: structured("- fix(release): package the rpm"),
    }),
    false,
  );
});

test("a prerelease with only internal dependency locks shows those changes", () => {
  const rel = {
    tag_name: "v1.0.0-rc.4",
    prerelease: true,
    published_at: "2026-12-01T00:00:00Z",
    html_url: "https://example.invalid/r",
    body: structured("- None in this range.", "- chore(deps): lock node"),
    assets: [{}],
  };
  assert.equal(isPackagingOnly(rel), false);
  const { entries, skipped } = buildEntries([rel], {});
  assert.equal(skipped.length, 0);
  assert.equal(entries[0].source, "release");
  assert.equal(entries[0].note, "chore(deps): lock node");
});

test("reviewed notes take priority over the release's own GitHub notes", () => {
  const first = buildEntries(
    snapshot.releases,
    {
      "v0.3.0-rc.15": {
        note: "A reviewed note.",
        details: ["A reviewed detail."],
      },
    },
    history,
  ).entries[0];
  assert.equal(first.source, "reviewed");
  assert.equal(first.note, "A reviewed note.");
  assert.deepEqual(first.lines, [{ text: "A reviewed detail.", url: null }]);

  for (const fallback of [
    {},
    { "v0.3.0-rc.15": { note: "  " } },
    {
      "v0.3.0-rc.15": {
        note: "No plain-language summary has been written for this release yet.",
      },
    },
  ]) {
    const e = buildEntries(snapshot.releases, fallback, history).entries[0];
    assert.equal(e.source, "release");
    assert.equal(
      e.lines[0].text,
      "blvm-consensus: fix(consensus): rebuild reorg MTP windows and reject truncated tapscript pushes",
    );
  }
});

test("older releases that only link to commit history show their commits", () => {
  const { entries } = buildEntries(snapshot.releases, {}, history);
  const old = entries.find((e) => e.tag === "v0.1.80");
  assert.equal(old.source, "commits");
  assert.deepEqual(
    old.lines.map((l) => l.text),
    history["v0.1.80"].commits.map((c) =>
      c.message.replace(/\s*[\u2013\u2014]\s*/g, ", "),
    ),
  );
  assert.equal(
    old.sourceUrl,
    "https://github.com/BTCDecoded/blvm/compare/v0.1.79...v0.1.80",
  );
  const same = entries.find((e) => e.tag === "v0.1.59");
  assert.match(same.note, /same commit as v0.1.58/);
  assert.equal(
    historyNote(
      {
        commits: [],
        tagMessage: "Adds support for a new module.",
        taggedCommit: "other",
      },
      "v1",
    ).source,
    "tag",
  );
});

test("new releases without saved history fetch their commits without a token", async () => {
  const releases = [
    {
      tag_name: "v1.0.1",
      prerelease: false,
      published_at: "2027-01-02T00:00:00Z",
      body: "## Changes\n\nSee [commit history](https://github.com/BTCDecoded/blvm/compare/a...b)",
    },
    {
      tag_name: "v1.0.0",
      prerelease: false,
      published_at: "2027-01-01T00:00:00Z",
      body: "## Changes\n\n- Adds a new command.",
    },
  ];
  const calls = [];
  const loaded = await loadHistory({
    releases,
    fetchImpl: async (tag, base) => {
      calls.push([tag, base]);
      return {
        base,
        head: tag,
        commits: [{ sha: "1234567", message: "fix: read the config file" }],
      };
    },
  });
  assert.deepEqual(calls, [["v1.0.1", "v1.0.0"]]);
  assert.equal(
    buildEntries(releases, {}, loaded).entries[0].lines[0].text,
    "fix: read the config file",
  );
  const offline = await loadHistory({
    releases,
    offline: true,
    fetchImpl: async () => {
      throw new Error("must not fetch");
    },
  });
  assert.deepEqual(offline, {});
});

test("every release shows real content and no placeholder strings", () => {
  for (const source of [{}, notes]) {
    const { entries } = buildEntries(snapshot.releases, source, history);
    assert.equal(entries.length, 99);
    for (const e of entries) {
      const text = [e.note || "", ...e.lines.map((l) => l.text)]
        .filter(Boolean)
        .join("\n");
      assert.ok(text.trim(), e.tag);
      assert.notEqual(e.source, "missing", e.tag);
      for (const pattern of PLACEHOLDERS)
        assert.doesNotMatch(text, pattern, e.tag);
    }
  }
  for (const file of [
    "pages/blvm/releases.js",
    "data/blvm-release-notes.json",
  ]) {
    const content = fs.readFileSync(path.join(ROOT, file), "utf8");
    for (const pattern of PLACEHOLDERS)
      assert.doesNotMatch(content, pattern, file);
  }
  for (const value of Object.values(TEXT)) {
    for (const pattern of PLACEHOLDERS) assert.doesNotMatch(value, pattern);
  }
});

test("the reviewed notes file is keyed by tag with a note field", () => {
  assert.ok(notes && typeof notes === "object" && !Array.isArray(notes));
  for (const [tag, value] of Object.entries(notes)) {
    assert.match(tag, /^v\d/, tag);
    assert.ok(value && typeof value === "object" && !Array.isArray(value), tag);
    assert.ok(typeof value.note === "string" && value.note.trim(), tag);
    if (value.details !== undefined) {
      assert.ok(
        Array.isArray(value.details) &&
          value.details.every((d) => typeof d === "string" && d.trim()),
        tag,
      );
    }
  }
});

test("status line counts listed entries and uses the earliest listed date", () => {
  const { entries } = buildEntries(snapshot.releases, notes, history);
  const line = statusLine(entries);
  assert.match(line, /^99 BLVM releases since \d{4}-\d{2}-\d{2}\.$/);
  assert.equal(statusLine([]), TEXT.empty);
  assert.equal(
    statusLine([entries[0]]),
    `1 BLVM release since ${entries[0].date}.`,
  );
});

test("dates are Paramaribo dates", () => {
  const { entries } = buildEntries(snapshot.releases, notes, history);
  const rc15 = entries.find((e) => e.tag === "v0.3.0-rc.15");
  assert.equal(rc15.publishedAt, "2026-12-27T09:13:40Z");
  assert.equal(rc15.date, "2026-12-27");
});

test("public text has no em or en dashes", () => {
  const { entries } = buildEntries(snapshot.releases, notes, history);
  const all = [statusLine(entries), ...Object.values(TEXT)];
  for (const e of entries)
    all.push(e.note || "", ...e.lines.map((l) => l.text), e.sourceLabel || "");
  for (const s of all) assert.doesNotMatch(s, /[\u2013\u2014]/, s);
  assert.equal(noDashes("a \u2014 b"), "a, b");
});

test("a failed fetch falls back to the committed snapshot, without a token", async () => {
  const { raw, fromSnapshot } = await loadReleases({
    snapshot,
    fetchImpl: async () => {
      throw new Error("offline");
    },
  });
  assert.equal(fromSnapshot, true);
  assert.equal(raw.length, 100);
  const src = fs.readFileSync(path.join(ROOT, "lib/blvmReleases.mjs"), "utf8");
  assert.doesNotMatch(src, /GITHUB_TOKEN|Authorization/);
});

test("drafts are not listed", () => {
  const { entries } = buildEntries(
    [{ tag_name: "v9", draft: true, prerelease: false, body: "" }],
    {},
  );
  assert.equal(entries.length, 0);
});
