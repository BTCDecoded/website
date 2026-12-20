#!/usr/bin/env node
/**
 * Fetches BTCDecoded/blvm GitHub releases and writes
 * data/install-content.json for the Install page and for lib/blvmReleaseMeta.js
 * (badges / CTAs on other pages read the same artifact at build time).
 * The same bytes are written to data/install-content.fallback.json. That file
 * is what --fallback and a failed fetch copy back. The two files must match.
 *
 * Auth: set GITHUB_TOKEN in CI for reliable rate limits (public read is enough).
 * Local: unauthenticated works for occasional runs; use --fallback to skip fetch.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { blvmHistoryEntry, selectDisplayedReleases } from "./blvm-release-title.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DEST = path.join(ROOT, "data/install-content.json");
const STATIC = path.join(ROOT, "data/install-content.static.json");
const FALLBACK = path.join(ROOT, "data/install-content.fallback.json");

const args = new Set(process.argv.slice(2));

async function ghFetch(url) {
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const token = process.env.GITHUB_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, { headers });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub API ${res.status} ${url}: ${text.slice(0, 400)}`);
  }
  return res.json();
}

function semverFromTag(tag) {
  if (!tag) return "";
  return tag.startsWith("v") ? tag.slice(1) : tag;
}

function pickAsset(assets, slot) {
  const { suffix, includes } = slot.pick;
  const candidates = assets.filter((a) => {
    const n = a.name.toLowerCase();
    if (!n.endsWith(suffix.toLowerCase())) return false;
    return includes.every((frag) => n.includes(frag.toLowerCase()));
  });
  if (candidates.length > 0) return candidates[0];

  const loose = assets.filter((a) => a.name.toLowerCase().endsWith(suffix.toLowerCase()));
  return loose[0] ?? null;
}

function aggregateChecksumFilename(assets) {
  const hit = assets.find((a) => {
    const name = a.name.toLowerCase();
    return name === "checksums.sha256" || name === "sha256sums";
  });
  return hit?.name ?? null;
}

function perFileChecksumFilename(assets, pkgFilename) {
  const exact = `${pkgFilename}.sha256`;
  const hit = assets.find((a) => a.name === exact || a.name.toLowerCase() === exact.toLowerCase());
  return hit?.name ?? null;
}

function releaseDownloadUrl(repo, tag, filename) {
  return `https://github.com/${repo}/releases/download/${tag}/${filename}`;
}

function verifyForPackage(slot, filename, assets, verifyTemplate, repo, tag) {
  const aggregate = aggregateChecksumFilename(assets);
  const checksumsName = aggregate ?? "checksums.sha256";

  if (slot.id === "exe" || slot.id === "zip") {
    const checksumsUrl = releaseDownloadUrl(repo, tag, checksumsName);
    return (
      `# PowerShell — same folder as ${filename}\n` +
      `Invoke-WebRequest -Uri '${checksumsUrl}' -OutFile checksums.sha256\n` +
      `$expected = ((Get-Content checksums.sha256 | Select-String -SimpleMatch '${filename}').Line -split '\\s+')[0]\n` +
      `$actual = (Get-FileHash ${filename} -Algorithm SHA256).Hash\n` +
      `if ($expected.ToUpper() -eq $actual) { 'Checksum OK' } else { throw 'Checksum MISMATCH' }`
    );
  }

  if (aggregate) {
    const checksumsUrl = releaseDownloadUrl(repo, tag, aggregate);
    return (
      `# Run in the folder where you saved ${filename}\n` +
      `curl -LO ${checksumsUrl}\n` +
      `grep '${filename}' ${aggregate} | sha256sum --check`
    );
  }

  const checkName = perFileChecksumFilename(assets, filename);
  if (checkName) {
    return verifyTemplate.replaceAll("{{CHECKFILE}}", checkName);
  }
  return (
    `sha256sum ${filename}\n` +
    `# Compare the digest to ${checksumsName} on the GitHub release page`
  );
}

function installForPackage(slot, filename, downloadUrl) {
  if (slot.id === "exe" || slot.id === "zip") {
    return null;
  }
  return slot.installCmdTemplate.replaceAll("{{FILENAME}}", filename);
}

function runForPackage(slot, filename) {
  if (slot.id === "exe") {
    return `# PowerShell — after download + verify\n.\\${filename} --help`;
  }
  return null;
}

// docker.runCmd is the image in the blvm tree: uid 61100, data in /var/lib/blvm.
// The Linux .deb, .rpm, and Arch packages install blvm.service and do not enable it.
function substituteDocker(docker, semver) {
  if (!docker) return null;
  const sub = (s) => (s ?? "").replaceAll("{{VERSION}}", semver);
  return {
    ...docker,
    pullCmd: sub(docker.pullCmd),
    runCmd: sub(docker.runCmd),
  };
}

function buildPackages(staticData, assets, repo, tag, requireAll) {
  const packages = [];
  for (const slot of staticData.packageSlots) {
    const asset = pickAsset(assets, slot);
    if (!asset) {
      if (slot.optional || !requireAll) continue;
      throw new Error(`No release asset matches slot "${slot.id}" (${JSON.stringify(slot.pick)})`);
    }
    const filename = asset.name;
    const verify = verifyForPackage(slot, filename, assets, slot.verifyTemplate, repo, tag);
    const installCmd = installForPackage(slot, filename, asset.browser_download_url);
    const runCmd = runForPackage(slot, filename);

    packages.push({
      id: slot.id,
      label: slot.label,
      ext: slot.ext,
      icon: slot.icon,
      group: slot.group ?? null,
      description: slot.description,
      filename,
      downloadUrl: asset.browser_download_url,
      installCmd,
      runCmd,
      verify,
    });
  }
  if (packages.length === 0) {
    throw new Error("No matching release packages (check packageSlots vs release assets)");
  }
  return packages;
}

async function fetchCommonsNodeMeta(fallbackNote) {
  const uiRepo = "BTCDecoded/blvm-ui";
  const umbrelRepo = "BTCDecoded/commons-umbrel-store";
  const umbrelStoreUrl = `https://github.com/${umbrelRepo}`;
  let uiTag = null;
  let uiSemver = null;
  let uiUrl = `https://github.com/${uiRepo}/releases/latest`;
  let umbrelVer = null;

  try {
    const uiLatest = await ghFetch(`https://api.github.com/repos/${uiRepo}/releases/latest`);
    if (uiLatest && typeof uiLatest.tag_name === "string" && uiLatest.tag_name.trim()) {
      uiTag = uiLatest.tag_name.trim();
      uiSemver = semverFromTag(uiTag);
      if (typeof uiLatest.html_url === "string" && uiLatest.html_url) {
        uiUrl = uiLatest.html_url;
      }
    }
  } catch (e) {
    console.warn("fetch-blvm-release: could not fetch blvm-ui latest release:", e.message ?? e);
  }

  try {
    const res = await fetch(
      `https://raw.githubusercontent.com/${umbrelRepo}/main/btc-commons-node-view/umbrel-app.yml`,
    );
    if (res.ok) {
      const yml = await res.text();
      const m = yml.match(/^version:\s*["']?([^"'\s#]+)["']?/m);
      if (m && m[1]) umbrelVer = m[1].trim();
    }
  } catch (e) {
    console.warn("fetch-blvm-release: could not fetch commons-umbrel-store version:", e.message ?? e);
  }

  const effectiveUmbrel = umbrelVer ?? uiSemver;
  let comingSoonNote = fallbackNote ?? "";
  if (uiSemver && effectiveUmbrel) {
    comingSoonNote = `Commons Node ${uiSemver} (${uiUrl}) · Umbrel App Store: ${umbrelStoreUrl} (app ${effectiveUmbrel}).`;
  } else if (effectiveUmbrel) {
    comingSoonNote = `Umbrel App Store: ${umbrelStoreUrl} (app ${effectiveUmbrel}).`;
  }

  return {
    comingSoonNote,
    commonsNode: {
      tag: uiTag,
      semver: uiSemver,
      releasesUrl: uiUrl,
      umbrelAppVersion: effectiveUmbrel,
      umbrelStoreUrl,
    },
  };
}

async function main() {
  if (!fs.existsSync(STATIC)) {
    console.error("fetch-blvm-release: missing", STATIC);
    process.exit(1);
  }
  const staticData = JSON.parse(fs.readFileSync(STATIC, "utf8"));
  const repo = staticData.releaseRepo ?? "BTCDecoded/blvm";

  if (args.has("--fallback")) {
    if (fs.existsSync(FALLBACK)) {
      fs.copyFileSync(FALLBACK, DEST);
      console.log("fetch-blvm-release: copied install-content.fallback.json → install-content.json");
      return;
    }
    console.warn("fetch-blvm-release: no fallback file, keeping existing install-content.json");
    return;
  }

  // In CI the workflow runs this script once with GITHUB_TOKEN and --strict.
  // The npm preexport/prebuild hooks then run it again without a token, which
  // can hit the unauthenticated rate limit. Keep the file the first run wrote.
  if (process.env.CI === "true" && !process.env.GITHUB_TOKEN && !args.has("--strict") && fs.existsSync(DEST)) {
    console.log("fetch-blvm-release: CI without GITHUB_TOKEN, keeping existing install-content.json");
    return;
  }

  try {
    const releasesList = await ghFetch(
      `https://api.github.com/repos/${repo}/releases?per_page=30`,
    );
    const published = Array.isArray(releasesList)
      ? releasesList.filter((r) => !r.draft)
      : [];
    const picked = selectDisplayedReleases(published);
    const primary = picked.primary;
    if (!primary) throw new Error("No published GitHub release to display");
    const tag = primary.tag_name ?? "unknown";
    const releasesTagUrl = primary.html_url ?? `https://github.com/${repo}/releases/tag/${tag}`;
    const releasesLatestUrl = releasesTagUrl;
    const semver = semverFromTag(tag);
    const assets = primary.assets ?? [];
    const releaseHistory = published.slice(0, 8).map((r) => blvmHistoryEntry(r));
    const secondary = picked.secondary;
    const prerelease =
      secondary && secondary.tag_name && secondary.tag_name !== tag
        ? {
            tag: secondary.tag_name.trim(),
            name: `blvm ${secondary.tag_name.trim()}`,
            url: typeof secondary.html_url === "string" ? secondary.html_url : "",
            publishedAt: secondary.published_at ?? "",
          }
        : null;

    const packages = buildPackages(staticData, assets, repo, tag, picked.phase === "release");
    const { comingSoonNote, commonsNode } = await fetchCommonsNodeMeta(staticData.comingSoonNote);

    const out = {
      version: 3,
      generatedAt: new Date().toISOString(),
      source: `github://${repo}`,
      release: {
        tag,
        semver,
        releasesLatestUrl,
        releasesTagUrl,
        body: primary.body ?? "",
      },
      commonsNode,
      releaseHistory,
      prerelease,
      packageGroups: staticData.packageGroups ?? [],
      page: staticData.page,
      packages,
      docker: substituteDocker(staticData.docker, semver),
      comingSoonNote,
      markdownDoc: staticData.markdownDoc ?? {},
    };

    const body = JSON.stringify(out, null, 2) + "\n";
    fs.mkdirSync(path.dirname(DEST), { recursive: true });
    fs.writeFileSync(DEST, body, "utf8");
    fs.writeFileSync(FALLBACK, body, "utf8");
    console.log(
      `fetch-blvm-release: wrote ${DEST} and ${FALLBACK} (tag ${tag}, ${packages.length} packages)`,
    );
  } catch (e) {
    console.error("fetch-blvm-release:", e.message ?? e);
    if (process.env.CI === "true" || args.has("--strict")) {
      process.exit(1);
    }
    if (fs.existsSync(FALLBACK)) {
      fs.copyFileSync(FALLBACK, DEST);
      console.warn("fetch-blvm-release: using install-content.fallback.json");
      return;
    }
    process.exit(1);
  }
}

main();
