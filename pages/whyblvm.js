const NAMES = [
  {
    name: "Orange Paper",
    href: "https://thebitcoincommons.org/orange-paper.html",
    external: true,
    clause: "The written consensus rules.",
  },
  {
    name: "blvm-consensus",
    href: "https://github.com/BTCDecoded/blvm-consensus",
    external: true,
    clause:
      "Whether Bitcoin accepts the transaction and the block. It does not open a socket.",
  },
  {
    name: "blvm-protocol",
    href: "https://github.com/BTCDecoded/blvm-protocol",
    external: true,
    clause:
      "The wire format for mainnet, testnet, testnet4, signet, and regtest.",
  },
  {
    name: "blvm-node",
    href: "https://github.com/BTCDecoded/blvm-node",
    external: true,
    clause: "Stores the chain, talks to peers, and serves RPC.",
  },
  {
    name: "blvm",
    href: "https://github.com/BTCDecoded/blvm",
    external: true,
    clause: "The binary.",
  },
  {
    name: "governance",
    href: "/governance/",
    external: false,
    clause: "Phase 1. Enforcement is off and the keys are test keys.",
  },
];

const GATES = [
  { n: 1, name: "Full chain", state: "met", detail: "" },
  {
    n: 2,
    name: "Spec lock",
    state: "met",
    detail:
      "A passing check means the spec-lock prover and Z3 accepted that function’s contract.",
  },
  { n: 3, name: "Tests", state: "met", detail: "The freeze test suites passed." },
  {
    n: 4,
    name: "Genesis",
    state: "met",
    detail: "One initial block download from genesis reached a recorded tip.",
  },
  {
    n: 5,
    name: "Crash",
    state: "met",
    detail:
      "Fifty kills during initial block download and fifty at rest. The tip matched after each restart.",
  },
  { n: 6, name: "Bounds", state: "met", detail: "The 72-hour memory band held." },
  {
    n: 7,
    name: "Artifacts",
    state: "met",
    detail:
      "A source build, a release binary, and the image returned the same regtest count.",
  },
  {
    n: 8,
    name: "Soak",
    state: "open",
    detail: "The 14-day run on three operator machines has not started.",
  },
  {
    n: 9,
    name: "Security",
    state: "met",
    detail: "The advisory record is published.",
  },
  {
    n: 10,
    name: "Version",
    state: "met",
    detail: "The version policy is written, and a signed beta tag exists.",
  },
  { n: 11, name: "Minimal", state: "met", detail: "The hardened build exists." },
];

const GATE_WORD = { met: "Cleared", open: "Open", unknown: "Unknown" };

export default function WhyBLVM() {
  return (
    <section id="why-blvm" className="section">
      <div className="container">
        <header className="page-head">
          <p className="page-kicker">The node</p>
          <h1>Why BLVM?</h1>
          <p className="page-lede">
            A Bitcoin full node with the consensus rules written down. Same
            chain as Bitcoin Core — not a new coin. Bitcoin Core defines the
            rules in practice. This node targets the{" "}
            <a href="https://thebitcoincommons.org/orange-paper.html">
              Orange Paper
            </a>.
          </p>
          <div className="home-ctas why-ctas">
            <a href="/install/" className="btn btn-primary">
              Install
            </a>
            <a href="/architecture/" className="btn btn-outline">
              Stack
            </a>
            <a
              href="https://thebitcoincommons.org/orange-paper.html"
              className="btn btn-outline"
              target="_blank"
              rel="noopener"
            >
              Orange Paper
            </a>
          </div>
        </header>

        <div className="node-project">
          <ol className="node-names">
            {NAMES.map((item) => (
              <li key={item.name}>
                <a
                  href={item.href}
                  {...(item.external
                    ? { target: "_blank", rel: "noopener" }
                    : {})}
                >
                  {item.name}
                </a>
                <span className="node-clause">{item.clause}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="gate-board gate-report">
          <p className="gate-kicker">The beta</p>
          <p className="gate-result">
            An operator Phase 1 and Phase 2 run through the Extra cache tip,
            about block 912723.
          </p>
          <p className="gate-limit">
            It is not a continuous attestation of every later mainnet tip.
          </p>
          <ol className="gate-track">
            {GATES.map((gate) => (
              <li key={gate.name} data-state={gate.state}>
                <span className="gate-num">
                  {String(gate.n).padStart(2, "0")}
                </span>
                <span className="gate-name">
                  {gate.name}
                  {gate.detail ? (
                    <span className="gate-detail">{gate.detail}</span>
                  ) : null}
                </span>
                <span className="gate-state">{GATE_WORD[gate.state]}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
