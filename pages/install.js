import React, { useEffect, useState } from "react";
import installContent from "../data/install-content.json";
import {
  blvmDisplayTag,
  blvmPrereleaseTag,
  blvmPrereleaseUrl,
  blvmReleasesLatestUrl,
  blvmReleasesTagUrl,
} from "../lib/blvmReleaseMeta";

const {
  page,
  release,
  packages,
  packageGroups = [],
  docker,
  commonsNode = {},
  releaseHistory = [],
} = installContent;

const consolePackages = commonsNode.packages ?? [];
const consolePackageGroups = commonsNode.packageGroups ?? [];
const consoleHistory = commonsNode.releaseHistory ?? [];

function formatReleaseDate(iso) {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(iso));
  } catch {
    return String(iso).slice(0, 10);
  }
}

function formatBytes(bytes) {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes <= 0) {
    return "";
  }
  const mb = bytes / (1024 * 1024);
  if (mb >= 10) return `${mb.toFixed(1)} MB`;
  return `${mb.toFixed(1)} MB`;
}

function hostPrefersArm() {
  if (typeof navigator === "undefined") return false;
  const ua = `${navigator.userAgent || ""} ${navigator.platform || ""}`.toLowerCase();
  return ua.includes("aarch64") || ua.includes("arm64");
}

function packageForHost(pkg) {
  if (!pkg?.altArch || !hostPrefersArm()) return pkg;
  const from = pkg.filename;
  const to = pkg.altArch.filename;
  const swap = (value) =>
    value && from && to ? value.replaceAll(from, to) : value;
  return {
    ...pkg,
    filename: to,
    sizeBytes: pkg.altArch.sizeBytes,
    downloadUrl: pkg.altArch.downloadUrl,
    installCmd: swap(pkg.installCmd),
    runCmd: swap(pkg.runCmd),
    verify: swap(pkg.verify),
    altArch: {
      label: pkg.ext === ".deb" ? "x86_64 (.deb)" : `x86_64 (${pkg.ext})`,
      filename: from,
      downloadUrl: pkg.downloadUrl,
      sizeBytes: pkg.sizeBytes,
    },
  };
}

function detectPlatformIndex(allPackages) {
  if (typeof navigator === "undefined" || !allPackages.length) return -1;
  const ua = `${navigator.userAgent || ""} ${navigator.platform || ""}`.toLowerCase();
  const findById = (ids) => allPackages.findIndex((p) => ids.includes(p.id));

  if (ua.includes("win")) {
    return findById(["windows-setup", "windows-zip", "exe"]);
  }
  if (ua.includes("linux")) {
    if (ua.includes("aarch64") || ua.includes("arm64")) {
      return findById(["linux-aarch64", "ui-linux-aarch64"]);
    }
    if (ua.includes("fedora") || ua.includes("rhel") || ua.includes("centos")) {
      return findById(["rpm", "ui-rpm"]);
    }
    if (ua.includes("arch")) {
      return findById(["pacman", "ui-pacman"]);
    }
    if (ua.includes("ubuntu") || ua.includes("debian")) {
      return findById(["deb", "ui-deb"]);
    }
  }
  return -1;
}

function groupPackages(allPackages, groups) {
  if (!groups?.length) {
    return [
      {
        title: null,
        items: allPackages.map((pkg, index) => ({ pkg, index })),
      },
    ];
  }

  const byGroup = new Map(
    groups.map((g) => [g.id, { title: g.title, items: [] }]),
  );
  const fallback = { title: "Other downloads", items: [] };

  allPackages.forEach((pkg, index) => {
    const bucket = pkg.group ? byGroup.get(pkg.group) : null;
    if (bucket) bucket.items.push({ pkg, index });
    else fallback.items.push({ pkg, index });
  });

  const ordered = groups
    .map((g) => byGroup.get(g.id))
    .filter((g) => g && g.items.length > 0);

  if (fallback.items.length > 0) ordered.push(fallback);
  return ordered;
}

function downloadLabel(ext) {
  if (!ext || ext === "binary") return "Download binary";
  return `Download ${ext}`;
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.left = "-9999px";
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(ta);
  if (!ok) throw new Error("copy failed");
}

function CopyCodeBlock({ step, label, code, className = "", regionLabel }) {
  const [copied, setCopied] = useState(false);
  const accessibleName = regionLabel || `${label} command`;

  async function handleCopy() {
    try {
      await copyText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.alert(
        "Could not copy to clipboard. Select the text and copy manually.",
      );
    }
  }

  return (
    <div className={`install-code-block${className ? ` ${className}` : ""}`}>
      <div className="code-header">
        <span className="install-step-label">
          {step ? <span className="install-step-num">{step}</span> : null}
          <span className="code-filename">{label}</span>
        </span>
        <button
          type="button"
          className={`code-copy-btn${copied ? " copied" : ""}`}
          onClick={handleCopy}
          aria-label={copied ? `${label} copied` : `Copy ${label} commands`}
        >
          <i
            className={`fa-solid ${copied ? "fa-check" : "fa-copy"}`}
            aria-hidden="true"
          />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre
        className="install-code-pre"
        tabIndex={0}
        role="region"
        aria-label={accessibleName}
      >
        {code}
      </pre>
    </div>
  );
}

function PackageCard({ pkg, active, detected, onClick }) {
  return (
    <button
      type="button"
      className={`install-pkg-card${active ? " active" : ""}`}
      onClick={onClick}
      aria-pressed={active}
    >
      {detected ? <span className="install-pkg-detected">Your OS</span> : null}
      <i className={`${pkg.icon} install-pkg-icon`} aria-hidden="true" />
      <span className="install-pkg-label">{pkg.label}</span>
      {pkg.ext && pkg.ext !== "binary" ? (
        <span className="install-pkg-ext">{pkg.ext}</span>
      ) : (
        <span className="install-pkg-ext">binary</span>
      )}
    </button>
  );
}

function PackagePicker({ packages: allPackages, groups, fallbackUrl }) {
  const [activePkg, setActivePkg] = useState(0);
  const [detectedPkg, setDetectedPkg] = useState(-1);

  useEffect(() => {
    const idx = detectPlatformIndex(allPackages);
    if (idx >= 0) {
      setDetectedPkg(idx);
      setActivePkg(idx);
    }
  }, [allPackages]);

  const pkg = packageForHost(allPackages[activePkg] ?? allPackages[0]);
  const groupedPackages = groupPackages(allPackages, groups);

  if (!pkg) return null;

  const sizeLabel = formatBytes(pkg.sizeBytes);
  const steps = [];
  if (pkg.verify) {
    steps.push({
      key: `${pkg.id}-verify`,
      label: "Verify SHA-256 checksum",
      code: pkg.verify,
      className: "install-code-verify",
      regionLabel: `${pkg.label} checksum verification command`,
    });
  }
  if (pkg.installCmd) {
    steps.push({
      key: `${pkg.id}-install`,
      label: pkg.group === "archives" ? "Extract archive" : "Install",
      code: pkg.installCmd,
      regionLabel: `${pkg.label} install command`,
    });
  }
  if (pkg.runCmd) {
    steps.push({
      key: `${pkg.id}-run`,
      label:
        pkg.id === "windows-setup"
          ? "Launch"
          : pkg.id.startsWith("ui-") || (pkg.runCmd || "").includes("3849")
            ? "Launch and open in browser"
            : "Start",
      code: pkg.runCmd,
      regionLabel: `${pkg.label} run command`,
    });
  }

  return (
    <>
      <div className="install-pkg-sections">
        {groupedPackages.map((section) => (
          <div key={section.title ?? "default"} className="install-pkg-section">
            {section.title ? (
              <h3 className="install-pkg-section-title">{section.title}</h3>
            ) : null}
            <div
              className={`install-pkg-grid install-pkg-grid--${section.items.length}`}
            >
              {section.items.map(({ pkg: p, index }) => (
                <PackageCard
                  key={p.id}
                  pkg={p}
                  active={index === activePkg}
                  detected={index === detectedPkg}
                  onClick={() => setActivePkg(index)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="install-detail">
        <div className="install-detail-head">
          <div className="install-detail-info">
            <h3 className="install-detail-title">
              <i
                className={`${pkg.icon} install-detail-icon`}
                aria-hidden="true"
              />
              {pkg.label}
            </h3>
            <p className="install-detail-desc">{pkg.description}</p>
            {pkg.filename ? (
              <div className="install-file-meta">
                <code className="install-file-name">{pkg.filename}</code>
                {sizeLabel ? (
                  <span className="install-file-size">{sizeLabel}</span>
                ) : null}
                {pkg.altArch ? (
                  <a
                    href={pkg.altArch.downloadUrl}
                    className="install-alt-arch"
                    target="_blank"
                    rel="noopener"
                  >
                    Also {pkg.altArch.label}
                    {pkg.altArch.sizeBytes
                      ? ` (${formatBytes(pkg.altArch.sizeBytes)})`
                      : ""}{" "}
                    ↓
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
          <a
            href={pkg.downloadUrl ?? fallbackUrl}
            className="btn btn-primary install-dl-btn"
            target="_blank"
            rel="noopener"
          >
            <i className="fa-solid fa-download" aria-hidden="true" />
            <span>{downloadLabel(pkg.ext)}</span>
          </a>
        </div>

        {steps.length > 0 ? (
          <div className="install-cmd-steps">
            {steps.map((s, idx) => (
              <CopyCodeBlock
                key={s.key}
                step={steps.length > 1 ? idx + 1 : null}
                label={s.label}
                code={s.code}
                className={s.className}
                regionLabel={s.regionLabel}
              />
            ))}
          </div>
        ) : null}
      </div>
    </>
  );
}

function CliPreview() {
  const ver = blvmDisplayTag.replace(/^v/, "");
  return (
    <div className="install-preview-frame install-cli-preview" aria-hidden="true">
      <div className="install-cli-preview__bar">
        <span />
        <span />
        <span />
        <em>blvm — mainnet</em>
      </div>
      <div className="install-cli-preview__body">
        <div className="install-cli-line">
          <span className="install-cli-prompt">$</span>
          <span className="install-cli-cmd">blvm --version</span>
        </div>
        <div className="install-cli-line install-cli-out">blvm {ver}</div>
        <div className="install-cli-line install-cli-gap">
          <span className="install-cli-prompt">$</span>
          <span className="install-cli-cmd">
            blvm --config blvm-mainnet-ibd.toml.example --network mainnet
          </span>
        </div>
        <div className="install-cli-line">
          <span className="install-cli-lvl">info</span>
          <span className="install-cli-out">blvm {ver} · mainnet</span>
        </div>
        <div className="install-cli-line">
          <span className="install-cli-lvl">info</span>
          <span className="install-cli-out">
            p2p listening on <strong>0.0.0.0:8333</strong>
          </span>
        </div>
        <div className="install-cli-line">
          <span className="install-cli-lvl">info</span>
          <span className="install-cli-out">
            rpc loopback on <strong>127.0.0.1:8332</strong>
          </span>
        </div>
        <div className="install-cli-line">
          <span className="install-cli-lvl install-cli-lvl--ok">sync</span>
          <span className="install-cli-out">connecting to peers...</span>
        </div>
      </div>
    </div>
  );
}

export default function Install() {
  const hasGui = consolePackages.length > 0;
  const [mode, setMode] = useState("cli");

  useEffect(() => {
    function syncFromHash() {
      const hash = (window.location.hash || "").toLowerCase();
      if (hasGui && (hash === "#commons-node" || hash === "#gui")) {
        setMode("gui");
      } else if (hash === "#blvm" || hash === "#cli") {
        setMode("cli");
      }
    }
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [hasGui]);

  function selectMode(nextMode) {
    setMode(nextMode);
    if (typeof window !== "undefined" && window.history?.replaceState) {
      const nextHash = nextMode === "gui" ? "#commons-node" : "#blvm";
      window.history.replaceState(null, "", nextHash);
    }
  }

  const isGui = mode === "gui" && hasGui;
  const activeHistory = isGui
    ? consoleHistory.slice(0, 4)
    : releaseHistory.slice(0, 4);
  const allArtifactsUrl = isGui
    ? commonsNode.allReleasesUrl || commonsNode.releasesUrl
    : blvmReleasesLatestUrl || release.releasesLatestUrl;
  const sourceUrl = isGui
    ? page.commonsNodeSourceUrl || "https://github.com/BTCDecoded/blvm-ui"
    : page.buildFromSourceUrl;

  return (
    <section id="install" className="section install-page">
      <div className="container">
        <header className="page-head install-header">
          <h1>{page.title}</h1>
          <p className="page-lede">{page.lead}</p>
        </header>

        <div
          className="install-mode-grid"
          role="tablist"
          aria-label="Choose Command line or Desktop GUI"
        >
          <div
            className={`install-mode-card install-mode-card--cli${!isGui ? " is-active" : ""}`}
          >
            <div className="install-mode-top">
              <span className="install-badge install-badge--cli">
                <i className="fa-solid fa-terminal" aria-hidden="true" />
                Command line
              </span>
              <span className="install-mode-ver">{blvmDisplayTag}</span>
            </div>

            <div className="install-mode-title-row">
              <button
                type="button"
                id="tab-cli"
                role="tab"
                aria-selected={!isGui}
                aria-controls="panel-cli"
                className="install-mode-tab"
                onClick={() => selectMode("cli")}
              >
                BLVM
              </button>
              <p className="install-mode-summary">
                Headless Bitcoin full node daemon for terminals, systemd, and
                Docker.
              </p>
            </div>

            <CliPreview />
          </div>

          {hasGui ? (
            <div
              className={`install-mode-card install-mode-card--gui${isGui ? " is-active" : ""}`}
            >
              <div className="install-mode-top">
                <span className="install-badge install-badge--gui">
                  <i className="fa-solid fa-desktop" aria-hidden="true" />
                  Desktop GUI
                </span>
                <span className="install-mode-ver">
                  {commonsNode.tag || `v${commonsNode.semver}`}
                </span>
              </div>

              <div className="install-mode-title-row">
                <button
                  type="button"
                  id="tab-gui"
                  role="tab"
                  aria-selected={isGui}
                  aria-controls="panel-gui"
                  className="install-mode-tab"
                  onClick={() => selectMode("gui")}
                >
                  Commons Node
                </button>
                <p className="install-mode-summary">
                  Browser dashboard. Installs and runs BLVM for you — or watches
                  an existing node.
                </p>
              </div>

              <div className="install-preview-frame install-gui-preview">
                <img
                  src="/assets/commons-node-gui.jpg"
                  alt="Commons Node GUI: sync progress, peer globe, and latest blocks"
                  width="1600"
                  height="1000"
                />
              </div>
            </div>
          ) : null}
        </div>

        {!isGui ? (
          <div
            id="panel-cli"
            role="tabpanel"
            aria-labelledby="tab-cli"
            className="install-workspace"
          >
            <div className="install-workspace-head" id="blvm">
              <div>
                <h2>Download BLVM</h2>
              </div>
              <div className="install-workspace-links">
                <a
                  href={blvmReleasesTagUrl || release.releasesTagUrl}
                  className="install-release-pill"
                  target="_blank"
                  rel="noopener"
                >
                  <span>{blvmDisplayTag} on GitHub</span>
                  <span aria-hidden="true">→</span>
                </a>
                {blvmPrereleaseTag ? (
                  <a
                    href={blvmPrereleaseUrl}
                    className="install-release-pill install-release-pill--muted"
                    target="_blank"
                    rel="noopener"
                  >
                    Pre-release: {blvmPrereleaseTag}
                  </a>
                ) : null}
              </div>
            </div>

            <PackagePicker
              packages={packages}
              groups={packageGroups}
              fallbackUrl={blvmReleasesLatestUrl || release.releasesLatestUrl}
            />

            {docker ? (
              <div className="install-secondary-card install-docker">
                <div className="install-detail-head">
                  <div className="install-detail-info">
                    <h3 className="install-detail-title">
                      <i
                        className={`${docker.icon} install-detail-icon`}
                        aria-hidden="true"
                      />
                      {docker.title}
                    </h3>
                    <p className="install-detail-desc">{docker.description}</p>
                  </div>
                </div>

                <div className="install-cmd-steps">
                  <CopyCodeBlock
                    key="docker-pull"
                    step={1}
                    label="Pull image"
                    code={docker.pullCmd}
                    regionLabel={`${docker.title} pull command`}
                  />
                  <CopyCodeBlock
                    key="docker-run"
                    step={2}
                    label="Run container"
                    code={docker.runCmd}
                    regionLabel={`${docker.title} run command`}
                  />
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div
            id="panel-gui"
            role="tabpanel"
            aria-labelledby="tab-gui"
            className="install-workspace"
          >
            <div className="install-workspace-head" id="commons-node">
              <div>
                <h2>Download Commons Node</h2>
                <p className="install-workspace-sub">
                  Linux opens at <code>http://127.0.0.1:3849</code>. Windows
                  uses the desktop installer. First-run setup can download and
                  run BLVM.
                </p>
              </div>
              <div className="install-workspace-links">
                <a
                  href={commonsNode.releasesUrl}
                  className="install-release-pill"
                  target="_blank"
                  rel="noopener"
                >
                  <span>
                    {commonsNode.tag || commonsNode.semver} on GitHub
                  </span>
                  <span aria-hidden="true">→</span>
                </a>
              </div>
            </div>

            <PackagePicker
              packages={consolePackages}
              groups={consolePackageGroups}
              fallbackUrl={commonsNode.releasesUrl}
            />

            {commonsNode.umbrelStoreUrl ? (
              <div className="install-secondary-card install-umbrel">
                <div className="install-detail-head install-detail-head--compact">
                  <div className="install-detail-info">
                    <h3 className="install-detail-title">
                      <i
                        className="fa-solid fa-server install-detail-icon"
                        aria-hidden="true"
                      />
                      Umbrel Community Store
                    </h3>
                    <p className="install-detail-desc">
                      Running Umbrel? Add the Bitcoin Commons community app
                      store for one-click installs and automatic updates
                      {commonsNode.umbrelAppVersion
                        ? ` (app ${commonsNode.umbrelAppVersion})`
                        : ""}
                      .
                    </p>
                  </div>
                  <a
                    href={commonsNode.umbrelStoreUrl}
                    className="btn btn-outline install-dl-btn"
                    target="_blank"
                    rel="noopener"
                  >
                    View Umbrel store →
                  </a>
                </div>
              </div>
            ) : null}
          </div>
        )}

        <div className="install-meta-grid">
          {activeHistory.length > 0 ? (
            <div className="install-history">
              <h3 className="install-history-heading">
                Recent {isGui ? "Commons Node" : "BLVM"} releases
              </h3>
              <ul className="install-history-list">
                {activeHistory.map((r) => (
                  <li key={r.tag}>
                    <a href={r.url} target="_blank" rel="noopener">
                      <span className="install-history-tag">{r.tag}</span>
                      {r.prerelease ? (
                        <span className="install-history-kind">pre-release</span>
                      ) : null}
                      {r.publishedAt ? (
                        <span className="install-history-date">
                          {formatReleaseDate(r.publishedAt)}
                        </span>
                      ) : null}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="install-more-card">
            <h3 className="install-history-heading">More options</h3>
            <ul className="install-more-list">
              <li>
                <a href={allArtifactsUrl} target="_blank" rel="noopener">
                  <span>All {isGui ? "Commons Node" : "BLVM"} artifacts on GitHub Releases</span>
                  <span aria-hidden="true">→</span>
                </a>
              </li>
              <li>
                <a href={sourceUrl} target="_blank" rel="noopener">
                  <span>Build {isGui ? "Commons Node" : "BLVM"} from source</span>
                  <span aria-hidden="true">→</span>
                </a>
              </li>
              <li>
                <a
                  href={page.verificationGuideUrl}
                  target="_blank"
                  rel="noopener"
                >
                  <span>Installation and verification guide</span>
                  <span aria-hidden="true">→</span>
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
