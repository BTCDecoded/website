import Head from "next/head";

const DEST = "/skills/";

export default function ForAgentsRedirect() {
  return (
    <>
      <Head>
        <title>Skills · BTCDecoded</title>
        <link rel="canonical" href="https://btcdecoded.org/skills/" />
        <meta httpEquiv="refresh" content={`0; url=${DEST}`} />
      </Head>
      <section className="section">
        <div className="container">
          <h1>Skills</h1>
          <p>
            <a href={DEST}>Continue to the skill</a>
          </p>
        </div>
      </section>
    </>
  );
}
