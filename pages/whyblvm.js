const GATES = [
  {
    n: 1,
    name: "Full chain",
    state: "met",
    group: "shown",
    detail: "",
  },
  {
    n: 2,
    name: "Spec lock",
    state: "met",
    group: "shown",
    detail:
      "A passing check means the spec-lock prover and Z3 accepted that function’s contract.",
  },
  {
    n: 3,
    name: "Tests",
    state: "met",
    group: "shown",
    detail: "The freeze test suites passed.",
  },
  {
    n: 4,
    name: "Genesis",
    state: "met",
    group: "shown",
    detail: "One initial block download from genesis reached a recorded tip.",
  },
  {
    n: 5,
    name: "Crash",
    state: "met",
    group: "binary",
    detail:
      "Fifty kills during initial block download and fifty at rest. The tip matched after each restart.",
  },
  {
    n: 6,
    name: "Bounds",
    state: "met",
    group: "binary",
    detail: "The 72-hour memory band held.",
  },
  {
    n: 7,
    name: "Artifacts",
    state: "met",
    group: "binary",
    detail:
      "A source build, a release binary, and the image returned the same regtest count.",
  },
  {
    n: 9,
    name: "Security",
    state: "met",
    group: "binary",
    detail: "The advisory record is published.",
  },
  {
    n: 10,
    name: "Version",
    state: "met",
    group: "binary",
    detail: "The version policy is written, and a signed beta tag exists.",
  },
  {
    n: 11,
    name: "Minimal",
    state: "met",
    group: "binary",
    detail: "The hardened build exists.",
  },
  {
    n: 8,
    name: "Soak",
    state: "open",
    group: "open",
    detail: "The 14-day run on three operator machines has not started.",
  },
];

const GATE_WORD = { met: "Cleared", open: "Open", unknown: "Unknown" };

function GateList({ gates }) {
  return (
    <ol className="gate-track">
      {gates.map((gate) => (
        <li key={gate.name} data-state={gate.state}>
          <span className="gate-num">{String(gate.n).padStart(2, "0")}</span>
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
  );
}

export default function WhyBLVM() {
  const shown = GATES.filter((gate) => gate.group === "shown");
  const binary = GATES.filter((gate) => gate.group === "binary");
  const open = GATES.filter((gate) => gate.group === "open");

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
              against Bitcoin Core / libbitcoinkernel.{" "}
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

        <div className="gate-board">
          <p className="gate-kicker">Shown</p>
          <p className="gate-lede">
            An operator Phase 1 and Phase 2 run through the Extra cache tip,
            about block 912723.
          </p>
          <GateList gates={shown} />
        </div>

        <div className="gate-board gate-board--quiet">
          <p className="gate-kicker">The beta binary</p>
          <p className="gate-lede">Properties of that build.</p>
          <GateList gates={binary} />
        </div>

        <div className="gate-board gate-board--open">
          <p className="gate-kicker">Not shown</p>
          <p className="gate-lede">
            The chain result is not a continuous attestation of every later
            mainnet tip.
          </p>
          <GateList gates={open} />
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
