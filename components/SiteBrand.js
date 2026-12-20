import Link from "next/link";

export default function SiteBrand({ className = "", onClick, dark = false }) {
  if (dark) {
    return (
      <Link
        href="/"
        className={`site-brand site-brand--flagship${className ? ` ${className}` : ""}`}
        aria-label="BTCDecoded home"
        onClick={onClick}
      >
        <img
          src="/assets/btcdecoded-lockup-dark.svg"
          alt=""
          className="site-brand__img site-brand__img--flagship"
          width={174}
          height={29}
        />
      </Link>
    );
  }

  return (
    <Link
      href="/"
      className={`site-brand${className ? ` ${className}` : ""}`}
      onClick={onClick}
    >
      <img
        src="/assets/logo.png"
        alt="BTCDecoded"
        className="site-brand__img site-brand__img--light"
        width={870}
        height={285}
      />
      <img
        src="/assets/logo-white.png"
        alt=""
        className="site-brand__img site-brand__img--forced-dark"
        width={870}
        height={285}
        aria-hidden="true"
      />
    </Link>
  );
}
