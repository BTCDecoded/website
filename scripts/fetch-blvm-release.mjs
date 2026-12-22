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

function matchAsset(assets, pick) {
  if (!pick) return null;
  const { suffix, includes = [], excludes = [] } = pick;
  const candidates = assets.filter((a) => {
    const n = a.name.toLowerCase();
    if (!n.endsWith(suffix.toLowerCase())) return false;
    if (!includes.every((frag) => n.includes(frag.toLowerCase()))) return false;
    if (excludes.some((frag) => n.includes(frag.toLowerCase()))) return false;
    return true;
  });
  return candidates[0] ?? null;
}

function pickAsset(assets, slot) {
  const exact = matchAsset(assets, slot.pick);
  if (exact) return exact;

  const { suffix, excludes = [] } = slot.pick;
  const loose = assets.filter((a) => {
    const n = a.name.toLowerCase();
    if (!n.endsWith(suffix.toLowerCase())) return false;
    return !excludes.some((frag) => n.includes(frag.toLowerCase()));
  });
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

  if (slot.id === "exe" || slot.id === "zip" || slot.id === "windows-zip" || slot.id === "windows-node-zip" || slot.id === "windows-setup") {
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

function fillTemplate(template, filename, tag) {
  if (!template) return null;
  return template
    .replaceAll("{{FILENAME}}", filename)
    .replaceAll("{{TAG}}", tag)
    .replaceAll("{{VERSION}}", semverFromTag(tag));
}

function installForPackage(slot, filename, tag) {
  if (slot.installCmdTemplate) {
    return fillTemplate(slot.installCmdTemplate, filename, tag);
  }
  return null;
}

function runForPackage(slot, filename, tag) {
  if (slot.runCmdTemplate) {
    return fillTemplate(slot.runCmdTemplate, filename, tag);
  }
  return null;
}

// docker.runCmd is the image in the blvm tree: uid 61100, data in /var/lib/blvm,
// and the mainnet IBD config at /etc/blvm/blvm.toml.
// The Linux packages install blvm.service, copy that config on first install,
// and leave the unit disabled.
function substituteDocker(docker, semver) {
  if (!docker) return null;
  const sub = (s) => (s ?? "").replaceAll("{{VERSION}}", semver);
  return {
    ...docker,
    pullCmd: sub(docker.pullCmd),
    runCmd: sub(docker.runCmd),
  };
}

function buildPackages(slots, assets, repo, tag, requireAll) {
  const packages = [];
  for (const slot of slots) {
    const asset = pickAsset(assets, slot);
    if (!asset) {
      if (slot.optional || !requireAll) continue;
      throw new Error(`No release asset matches slot "${slot.id}" (${JSON.stringify(slot.pick)})`);
    }
    const filename = asset.name;
    const verify = verifyForPackage(slot, filename, assets, slot.verifyTemplate, repo, tag);
    const installCmd = installForPackage(slot, filename, tag);
    const runCmd = runForPackage(slot, filename, tag);

    const altAsset = slot.altPick ? matchAsset(assets, slot.altPick) : null;
    const altArch = altAsset
      ? {
          label: slot.altPick.label,
          filename: altAsset.name,
          downloadUrl: altAsset.browser_download_url,
          sizeBytes: typeof altAsset.size === "number" ? altAsset.size : null,
        }
      : null;

    packages.push({
      id: slot.id,
      label: slot.label,
      ext: slot.ext,
      icon: slot.icon,
      group: slot.group ?? null,
      description: slot.description,
      filename,
      sizeBytes: typeof asset.size === "number" ? asset.size : null,
      downloadUrl: asset.browser_download_url,
      altArch,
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

async function fetchCommonsNode(staticData, requireAll) {
  const uiRepo = "BTCDecoded/blvm-ui";
  const umbrelRepo = "BTCDecoded/commons-umbrel-store";
  const umbrelStoreUrl = `https://github.com/${umbrelRepo}`;
  const uiLatest = await ghFetch(`https://api.github.com/repos/${uiRepo}/releases/latest`);
  const uiTag = typeof uiLatest?.tag_name === "string" ? uiLatest.tag_name.trim() : "";
  if (!uiTag) {
    throw new Error("No published Commons Node GitHub release to display");
  }
  const uiSemver = semverFromTag(uiTag);
  const uiUrl =
    typeof uiLatest.html_url === "string" && uiLatest.html_url
      ? uiLatest.html_url
      : `https://github.com/${uiRepo}/releases/tag/${uiTag}`;
  const packages = buildPackages(
    staticData.commonsNodePackageSlots ?? [],
    uiLatest.assets ?? [],
    uiRepo,
    uiTag,
    requireAll,
  );

  let umbrelVer = null;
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

  let releaseHistory = [];
  try {
    const uiList = await ghFetch(`https://api.github.com/repos/${uiRepo}/releases?per_page=8`);
    if (Array.isArray(uiList)) {
      releaseHistory = uiList
        .filter((r) => r && !r.draft && typeof r.tag_name === "string" && r.tag_name.trim())
        .slice(0, 6)
        .map((r) => ({
          tag: r.tag_name.trim(),
          name: `Commons Node ${r.tag_name.trim()}`,
          url: typeof r.html_url === "string" ? r.html_url : "",
          publishedAt: r.published_at ?? "",
          prerelease: r.prerelease === true,
        }));
    }
  } catch (e) {
    console.warn("fetch-blvm-release: could not fetch blvm-ui release history:", e.message ?? e);
  }

  return {
    tag: uiTag,
    semver: uiSemver,
    releasesUrl: uiUrl,
    allReleasesUrl: `https://github.com/${uiRepo}/releases`,
    umbrelAppVersion: umbrelVer ?? uiSemver,
    umbrelStoreUrl,
    packageGroups: staticData.commonsNodePackageGroups ?? [],
    packages,
    releaseHistory,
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

    const packages = buildPackages(
      staticData.packageSlots,
      assets,
      repo,
      tag,
      picked.phase === "release",
    );
    const commonsNode = await fetchCommonsNode(staticData, true);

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
      markdownDoc: staticData.markdownDoc ?? {},
    };

    const body = JSON.stringify(out, null, 2) + "\n";
    fs.mkdirSync(path.dirname(DEST), { recursive: true });
    fs.writeFileSync(DEST, body, "utf8");
    fs.writeFileSync(FALLBACK, body, "utf8");
    console.log(
      `fetch-blvm-release: wrote ${DEST} and ${FALLBACK} (tag ${tag}, ${packages.length} packages, Commons Node ${commonsNode.semver}, ${commonsNode.packages.length} packages)`,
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
