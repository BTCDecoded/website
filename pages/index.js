import Head from "next/head";
import Link from "next/link";

const BLVM_RELEASES_URL = "https://github.com/BTCDecoded/blvm/releases";

export default function IndexPage() {
  return (
    <>
      <Head>
        <meta name="theme-color" content="#0B0B0B" />
        <link rel="preload" href="/assets/blvm-glasswave.webp" as="image" />
      </Head>

      <section className="flagship-hero" aria-labelledby="blvm-heading">
        <div className="flagship-frame flagship-hero__inner">
          <div className="flagship-signature">
            <img
              src="/assets/blvm-node-mark.svg"
              alt=""
              width={29}
              height={27}
              aria-hidden="true"
            />
            <span className="flagship-product">BLVM</span>
            <small className="flagship-micro">Bitcoin full node</small>
          </div>

          <h1 id="blvm-heading" className="flagship-h1">
            <span>Bitcoin.</span>
            <span>Verified by you.</span>
          </h1>

          <p className="flagship-deck">
            Run an independent full node built to the Bitcoin Commons
            specification.
          </p>

          <div className="flagship-ctas">
            <Link href="/install/" className="flagship-btn">
              Install BLVM{" "}
              <span className="flagship-arrow" aria-hidden="true">
                ↗
              </span>
            </Link>
            <a
              className="flagship-textlink"
              href={BLVM_RELEASES_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Release notes{" "}
              <span className="flagship-arrow" aria-hidden="true">
                ↗
              </span>
            </a>
          </div>

          <div className="flagship-stage" aria-hidden="true">
            <img
              src="/assets/blvm-glasswave.webp"
              alt=""
              fetchPriority="high"
              decoding="async"
            />
          </div>

          <div
            className="flagship-captionbar flagship-frame"
            aria-hidden="true"
          >
            <span className="flagship-micro">01 / The node</span>
            <span className="flagship-micro">BTCDecoded software</span>
          </div>
        </div>
      </section>

      <section
        className="flagship-suite"
        aria-labelledby="intelligence-heading"
      >
        <div className="flagship-frame flagship-intel">
          <div className="flagship-index-title">
            <span className="flagship-micro">02 / The index</span>
            <strong>Intelligence</strong>
          </div>
          <div className="flagship-intel__copy">
            <h2 id="intelligence-heading">Search. Read. Verify.</h2>
            <p>
              Search Bitcoin’s public record and open the original passage
              behind each answer.
            </p>
          </div>
          <Link className="flagship-jump" href="/intelligence/">
            Explore Intelligence{" "}
            <span className="flagship-arrow" aria-hidden="true">
              ↗
            </span>
          </Link>
        </div>
      </section>

      <section className="flagship-funding" aria-labelledby="fund-heading">
        <div className="flagship-frame flagship-funding__inner">
          <div className="flagship-index-title">
            <span className="flagship-micro">03 / The funding</span>
            <strong>Plebly</strong>
          </div>
          <div className="flagship-funding__copy">
            <h2 id="fund-heading">Fund open-source Bitcoin work.</h2>
            <p>
              Plebly lists public Bitcoin development work and takes donations
              into on-chain escrow, not a custodial tip jar. Fund a listed
              Commons proposal, or donate to Commons directly.
            </p>
            <div className="flagship-funding__actions">
              <a
                href="https://plebly.fund/#projects"
                className="flagship-outline-btn"
                target="_blank"
                rel="noopener noreferrer"
              >
                Fund a listed proposal{" "}
                <span className="flagship-arrow" aria-hidden="true">
                  ↗
                </span>
              </a>
              <a
                href="https://plebly.fund/?type=direct#projects"
                className="flagship-textlink"
                target="_blank"
                rel="noopener noreferrer"
              >
                Donate to Commons{" "}
                <span className="flagship-arrow" aria-hidden="true">
                  ↗
                </span>
              </a>
              <a
                href="https://plebly.fund/about"
                className="flagship-textlink"
                target="_blank"
                rel="noopener noreferrer"
              >
                How Plebly works{" "}
                <span className="flagship-arrow" aria-hidden="true">
                  ↗
                </span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
