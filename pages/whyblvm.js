const GATES = [
  [
    "Full chain",
    "met",
    "An operator Phase 1 and Phase 2 run through the Extra cache tip, about block 912723. Not a continuous attestation of every later mainnet tip.",
  ],
  [
    "Spec lock",
    "met",
    "A passing check means the spec-lock prover and Z3 accepted that function’s contract.",
  ],
  ["Tests", "met", "The freeze test suites passed."],
  ["Genesis", "met", "One initial block download from genesis reached a recorded tip."],
  [
    "Crash",
    "met",
    "Fifty kills during initial block download and fifty at rest. The tip matched after each restart.",
  ],
  ["Bounds", "met", "The 72-hour memory band held."],
  [
    "Artifacts",
    "met",
    "A source build, a release binary, and the image returned the same regtest count.",
  ],
  ["Soak", "open", "The 14-day run on three operator machines has not started."],
  ["Security", "met", "The advisory record is published."],
  ["Version", "met", "The version policy is written, and a signed beta tag exists."],
  ["Minimal", "met", "The hardened build exists."],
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
            rules in practice. The{" "}
            <a
              href="https://thebitcoincommons.org/orange-paper.html"
              target="_blank"
              rel="noopener"
            >
              Orange Paper
            </a>{" "}
            is the document those rules were written into. This node targets
            that document.
          </p>
        </header>

        <div className="gate-board">
          <p className="gate-kicker">The beta run</p>
          <p className="gate-lede">
            Eleven gates. Full chain is the Extra-tip run through about block
            912723, not a continuous attestation. Soak is open.
          </p>
          <ol className="gate-track">
            {GATES.map(([name, state, detail], index) => (
              <li key={name} data-state={state}>
                <span className="gate-num">{String(index + 1).padStart(2, "0")}</span>
                <span className="gate-name">
                  {name}
                  <span className="gate-detail">{detail}</span>
                </span>
                <span className="gate-state">{GATE_WORD[state]}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="why-grid">
          <div className="why-card">
            <h3>The Orange Paper</h3>
            <p>
              The written consensus rules, extracted from how Bitcoin Core
              behaves. Implementations target that document.{" "}
              <a
                href="https://thebitcoincommons.org/orange-paper.html"
                target="_blank"
                rel="noopener"
              >
                Read the paper
              </a>
              {" · "}
              <a href="/orangepaper/">Supply proof on this site</a>
            </p>
          </div>

          <div className="why-card">
            <h3>Checked in layers</h3>
            <p>
              Property tests, libFuzzer, golden vectors, and a differential
              against Bitcoin Core / libbitcoinkernel. A passing Z3 check means
              the spec-lock prover and Z3 accepted that function’s contract.{" "}
              <a href="/architecture/">Compatibility is checked in layers</a>.
            </p>
          </div>

          <div className="why-card">
            <h3>Governance you can fork</h3>
            <p>
              Who can merge, which thresholds apply, and how long review
              windows last are in a public repository. Phase 1 is current.
              Enforcement is off and the keys are test keys. If you disagree
              with a rule you fork that repository, not the chain.{" "}
              <a href="/governance/">Governance</a>
            </p>
          </div>
        </div>

        <div className="home-ctas why-ctas">
          <a
            href="https://thebitcoincommons.org/orange-paper.html"
            className="btn btn-primary"
            target="_blank"
            rel="noopener"
          >
            Read the Orange Paper
          </a>
          <a href="/install/" className="btn btn-outline">
            Install
          </a>
          <a href="/architecture/" className="btn btn-outline">
            Stack
          </a>
        </div>
      </div>
    </section>
  );
}
