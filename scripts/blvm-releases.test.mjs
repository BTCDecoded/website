import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  TEXT,
  buildEntries,
  isPackagingOnly,
  loadReleases,
  noDashes,
  statusLine,
} from "../lib/blvmReleases.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const snapshot = JSON.parse(fs.readFileSync(path.join(ROOT, "data/blvm-releases.snapshot.json"), "utf8"));
const summaries = JSON.parse(fs.readFileSync(path.join(ROOT, "data/blvm-release-summaries.json"), "utf8"));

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
  const { entries, skipped, publishedCount } = buildEntries(snapshot.releases, summaries);
  assert.equal(publishedCount, 100);
  assert.deepEqual(skipped, ["v0.3.0-rc.18"]);
  assert.equal(entries.length, 99);
  assert.ok(!entries.some((e) => e.tag === "v0.3.0-rc.18"));
});

test("release candidates and betas are labeled prerelease", () => {
  const { entries } = buildEntries(snapshot.releases, summaries);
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
    isPackagingOnly({ tag_name: "v1.0.0-rc.2", prerelease: true, body: structured("- fix(release): package the x86_64 rpm for hyphenated rc versions") }),
    true,
  );
  assert.equal(
    isPackagingOnly({ tag_name: "v1.0.0-rc.3", prerelease: true, body: structured("- feat(pq): add CLI flags\n- fix(release): ship installable packages") }),
    false,
  );
  assert.equal(
    isPackagingOnly({ tag_name: "v1.0.0", prerelease: false, body: structured("- fix(release): package the rpm") }),
    false,
  );
});

test("a prerelease with only internal dependency locks is listed compactly, not skipped", () => {
  const rel = { tag_name: "v1.0.0-rc.4", prerelease: true, published_at: "2026-12-01T00:00:00Z", html_url: "https://example.invalid/r", body: structured("- None in this range.", "- chore(deps): lock node"), assets: [{}] };
  assert.equal(isPackagingOnly(rel), false);
  const { entries, skipped } = buildEntries([rel], {});
  assert.equal(skipped.length, 0);
  assert.equal(entries[0].compact, true);
  assert.equal(entries[0].noVisibleChange, true);
});

test("plain lines come only from the summaries file", () => {
  const { entries } = buildEntries(snapshot.releases, summaries);
  assert.ok(entries.every((e) => e.summary === null));
  const withSummary = buildEntries(snapshot.releases, { "BTCDecoded/blvm": { "v0.3.0-rc.15": "A written line." } });
  assert.equal(withSummary.entries[0].summary, "A written line.");
});

test("status line counts listed entries and uses the earliest listed date", () => {
  const { entries } = buildEntries(snapshot.releases, summaries);
  const line = statusLine(entries);
  assert.match(line, /^99 BLVM releases since \d{4}-\d{2}-\d{2}\.$/);
  assert.equal(statusLine([]), TEXT.empty);
  assert.equal(statusLine([entries[0]]), `1 BLVM release since ${entries[0].date}.`);
});

test("dates are Paramaribo dates", () => {
  const { entries } = buildEntries(snapshot.releases, summaries);
  const rc15 = entries.find((e) => e.tag === "v0.3.0-rc.15");
  assert.equal(rc15.publishedAt, "2026-12-27T09:13:40Z");
  assert.equal(rc15.date, "2026-12-27");
});

test("public text has no em or en dashes", () => {
  const { entries } = buildEntries(snapshot.releases, summaries);
  const all = [statusLine(entries), ...Object.values(TEXT)];
  for (const e of entries) all.push(e.summary || "", ...e.excerpt, ...e.internal);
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
  const { entries } = buildEntries([{ tag_name: "v9", draft: true, prerelease: false, body: "" }], {});
  assert.equal(entries.length, 0);
});
