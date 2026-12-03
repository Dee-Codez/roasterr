import Link from "next/link";

export function SiteNav({
  ctaLabel = "Roast mine",
  ctaHref = "/#roast",
}: {
  ctaLabel?: string;
  ctaHref?: string;
}) {
  return (
    <header className="nav">
      <div className="nav-inner">
        <Link href="/" className="brand" aria-label="RoastErr home">
          <span className="brand-mark">R</span>
          RoastErr
          <small>beta</small>
        </Link>
        <nav className="nav-links" aria-label="Main">
          <Link href="/#how">How it works</Link>
          <Link href="/r/sample-linkedin-poet">Sample roast</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href={ctaHref} className="nav-cta">
            {ctaLabel}
          </Link>
        </nav>
      </div>
    </header>
  );
}
