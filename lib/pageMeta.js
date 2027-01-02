export const SITE_ORIGIN = "https://btcdecoded.org";
export const SITE_NAME = "BTCDecoded";
export const DEFAULT_TITLE = "BTCDecoded";
export const DEFAULT_DESCRIPTION =
  "Cited search over Bitcoin’s public coordination record. Lightning. Model Context Protocol (MCP). BLVM is the node.";
export const OG_IMAGE = `${SITE_ORIGIN}/assets/og.jpg`;
const HOME_SHARE_IMAGE = `${SITE_ORIGIN}/assets/og-meet-the-stack-v1.jpg`;
export const ORG_LOGO = `${SITE_ORIGIN}/assets/brand/btcdecoded-stacked-mark-1024.png`;

const PAGES = {
  "/": {
    title: "BTCDecoded",
    description:
      "Independent Bitcoin software. Run BLVM to verify the chain, or use Intelligence to search Bitcoin’s public record and trace answers to the source.",
    image: HOME_SHARE_IMAGE,
    imageAlt: "BTCDecoded: Meet the stack. Three glass layers lit in orange and violet.",
  },
  "/intelligence": {
    title: "Intelligence · BTCDecoded",
    description:
      "Cited answers from Bitcoin’s public record. Lightning. Model Context Protocol (MCP).",
  },
  "/skills": {
    title: "Skills · BTCDecoded",
    description:
      "Install the BTCDecoded Intelligence skill and MCP connector for Claude, Claude Code, Cursor, Codex, and AGENTS.md agents.",
  },
  "/docs": {
    title: "Intelligence docs · BTCDecoded",
    description:
      "Connect to BTCDecoded Intelligence over Model Context Protocol (MCP): tools, Bearer keys, GitHub App.",
  },
  "/pricing": {
    title: "Plans · BTCDecoded",
    description:
      "Intelligence plans: Trial, Researcher, and Developer. Pay with Lightning.",
  },
  "/subscribe": {
    title: "Checkout · BTCDecoded",
    description: "Subscribe to BTCDecoded Intelligence. Lightning checkout.",
  },
  "/account": {
    title: "Account · BTCDecoded",
    description: "Sign in, manage your Intelligence plan, and copy connector fields.",
  },
  "/problem": {
    title: "Problem · BTCDecoded",
    description:
      "Hard chain rules, soft process above them. Bitcoin Commons publishes the spec and its governance model.",
  },
  "/architecture": {
    title: "Stack · BTCDecoded",
    description:
      "Orange Paper to blvm-consensus, protocol, node, SDK, and governance. The BLVM stack.",
  },
  "/orangepaper": {
    title: "Orange Paper · BTCDecoded",
    description:
      "The written Bitcoin consensus rules a second implementation can implement against.",
  },
  "/governance": {
    title: "Governance · BTCDecoded",
    description:
      "Published Bitcoin Commons rules and the written signature schedule. The schedule is not enforced on the repositories.",
  },
  "/whyblvm": {
    title: "Why BLVM? · BTCDecoded",
    description:
      "An independent Bitcoin full node that implements the Bitcoin Commons spec. Same chain as Bitcoin Core, not a new coin.",
  },
  "/blvm/releases": {
    title: "BLVM releases · BTCDecoded",
    description:
      "Published BLVM releases from GitHub Releases, with release notes and download links. Prereleases are labeled.",
  },
  "/install": {
    title: "Install · BTCDecoded",
    description:
      "Download the BLVM command-line node or the Commons Node GUI. GitHub Releases, with checksums.",
  },
  "/plugandplay": {
    title: "Pre-built nodes · BTCDecoded",
    description:
      "Planned Start9, Umbrel, myNode, and Parmanode paths. Install from GitHub Releases today.",
  },
  "/faq": {
    title: "FAQ · BTCDecoded",
    description:
      "Running a BLVM node, staying on the Bitcoin chain, and how the software is checked.",
  },
  "/support": {
    title: "Support · BTCDecoded",
    description:
      "Contact BTCDecoded about Intelligence billing, keys, checkout, and node questions.",
  },
  "/terms": {
    title: "Terms · BTCDecoded",
    description:
      "Terms for BTCDecoded Intelligence: Lightning plans, accounts, and the MCP connector.",
  },
  "/privacy": {
    title: "Privacy · BTCDecoded",
    description:
      "Privacy policy for BTCDecoded Intelligence and the GitHub App.",
  },
  "/third-party": {
    title: "Third-party services · BTCDecoded",
    description:
      "Third-party services used by BTCDecoded Intelligence and the GitHub App.",
  },
  "/security": {
    title: "Security · BTCDecoded",
    description:
      "Security and safety of the BTCDecoded Intelligence GitHub App: no merge verdicts, live-only private review.",
  },
};

export function canonicalUrl(pathname) {
  const path = (pathname || "/").replace(/\/$/, "") || "";
  if (!path) return `${SITE_ORIGIN}/`;
  return `${SITE_ORIGIN}${path}/`;
}

export function pageMeta(pathname) {
  const key = (pathname || "/").replace(/\/$/, "") || "/";
  const found = PAGES[key];
  return {
    title: found?.title || DEFAULT_TITLE,
    description: found?.description || DEFAULT_DESCRIPTION,
    url: canonicalUrl(pathname),
    image: found?.image || OG_IMAGE,
    imageAlt: found?.imageAlt || SITE_NAME,
  };
}

export const SITEMAP_PATHS = Object.keys(PAGES);
