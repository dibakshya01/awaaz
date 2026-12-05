import type { Metadata, Viewport } from "next";
import Shell from "@/components/Shell";
import "./globals.css";

export const metadata: Metadata = { title: "Awaaz · Voice-first civic grievance resolution", description: "Report by voice in English, Hindi or Bengali. Gemini understands, routes, and closes the loop.", manifest: "/manifest.webmanifest", appleWebApp: { capable: true, title: "Awaaz", statusBarStyle: "default" }, icons: { icon: "/icon.svg", apple: "/icon-180.png" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

// Applied before first paint so a dark-mode visitor never sees a white flash. Light is the default.
const THEME = `try{if(localStorage.getItem("awaaz_theme")==="dark")document.documentElement.dataset.theme="dark"}catch(e){}`;
export default function Root({ children }: { children: React.ReactNode }) {
  return (<html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head><body><Shell>{children}</Shell></body></html>);
}
