import Link from "next/link";

export default function NotFound() {
  return (<div className="narrow"><h2>Page not found</h2><div className="card form"><p>That page does not exist, or the link is out of date.</p><Link className="btn primary wide" href="/">Go to the home page</Link><Link className="btn wide" href="/report">Report a problem</Link></div></div>);
}
