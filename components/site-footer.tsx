import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell footer-inner">
        <span>
          RoastErr — built for people who deserve better than &ldquo;results-driven&rdquo;.
        </span>
        <div className="footer-links">
          <Link href="/r/sample-linkedin-poet">Sample roast</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/#roast">Roast mine</Link>
        </div>
      </div>
    </footer>
  );
}
