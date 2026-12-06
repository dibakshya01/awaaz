"use client";
import Link from "next/link";
import { useEffect } from "react";

/** Shown when a page fails to render, in place of the framework's blank error screen. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("page_error", error.digest || error.message); }, [error]);
  return (<div className="narrow"><h2>Something went wrong</h2><div className="card form"><p>This page could not be shown. Nothing you sent was lost. Please try again.</p><button type="button" className="btn primary wide" onClick={reset}>Try again</button><Link className="btn wide" href="/">Go to the home page</Link></div></div>);
}
