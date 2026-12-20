import Link from "next/link";

// BTCDecoded stacked lockup from the 2026-12-20 media kit release pack.
// Light surfaces use the orange stack with the near-black wordmark; the
// forced-dark (Chrome Auto Dark) case uses the orange stack with the light wordmark.
export default function SiteBrand({ className = "", onClick }) {
  return (
    <Link
      href="/"
      className={`site-brand${className ? ` ${className}` : ""}`}
      onClick={onClick}
    >
      <img
        src="/assets/brand/btcdecoded-stacked-lockup-on-light.svg"
        alt="BTCDecoded"
        className="site-brand__img site-brand__img--light"
        width={580}
        height={96}
      />
      <img
        src="/assets/brand/btcdecoded-stacked-lockup-on-dark.svg"
        alt=""
        className="site-brand__img site-brand__img--forced-dark"
        width={580}
        height={96}
        aria-hidden="true"
      />
    </Link>
  );
}
