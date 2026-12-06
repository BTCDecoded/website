export default function WhyBLVM() {
  return (
    <section id="why-blvm" className="section">
      <div className="container">
        <header className="page-head">
          <p className="page-kicker">The node</p>
          <h1>Why BLVM?</h1>
          <p className="page-lede">
            A Bitcoin full node with the consensus rules written down. Same
            chain as Bitcoin Core — not a new coin. The beta full-chain gate
            covers an operator Phase 1 and Phase 2 run through the Extra cache
            tip, about block 912723. It is not a continuous attestation of
            every later mainnet tip. Soak is open.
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
