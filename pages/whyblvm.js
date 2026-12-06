export default function WhyBLVM() {
  return (
    <section id="why-blvm" className="section">
      <div className="container">
        <header className="page-head">
          <p className="page-kicker">The node</p>
          <h1>Why BLVM?</h1>
          <p className="page-lede">
            A Bitcoin full node with the consensus rules written down. Same
            chain as Bitcoin Core — not a new coin. The rules are the{" "}
            <a
              href="https://thebitcoincommons.org/orange-paper.html"
              target="_blank"
              rel="noopener"
            >
              Orange Paper
            </a>
            .{" "}
            <a href="https://docs.btcdecoded.org/blvm/development/differential-testing.html">
              Compatibility is checked in layers
            </a>
            . The beta full-chain gate covers an operator Phase 1 and Phase 2
            run through the Extra cache tip, about block 912723. It is not a
            continuous attestation of every later mainnet tip. Soak is open.{" "}
            <a href="/governance/">Governance</a> is Phase 1. Enforcement is
            off and the keys are test keys.
          </p>
          <div className="home-ctas why-ctas">
            <a href="/install/" className="btn btn-primary">
              Install
            </a>
          </div>
        </header>
      </div>
    </section>
  );
}
