import Link from "next/link";
import { SiteNav } from "@/components/site-nav";

export default function NotFound() {
  return (
    <>
      <SiteNav />
      <main className="empty-state">
        <span className="kicker">404</span>
        <h1>This roast has left the building.</h1>
        <p>
          The link is dead, or the owner deleted it. Either way, there&apos;s
          nothing left to read.
        </p>
        <Link href="/" className="btn btn-ember">
          Roast a resume instead
        </Link>
      </main>
    </>
  );
}
