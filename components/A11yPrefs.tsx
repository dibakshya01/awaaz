"use client";
import { useEffect, useState } from "react";

type Prefs = { largeText: boolean; highContrast: boolean; reduceMotion: boolean };

const KEY = "awaaz_a11y";
const load = (): Prefs => {
  try {
    return { largeText: false, highContrast: false, reduceMotion: false, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return { largeText: false, highContrast: false, reduceMotion: false };
  }
};

function apply(p: Prefs) {
  const root = document.documentElement;
  root.dataset.a11yLarge = p.largeText ? "1" : "0";
  root.dataset.a11yContrast = p.highContrast ? "1" : "0";
  root.dataset.a11yMotion = p.reduceMotion ? "1" : "0";
}

/** Global accessibility preferences — available on every page, not a separate mode. */
export default function A11yPrefs() {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>({ largeText: false, highContrast: false, reduceMotion: false });
  useEffect(() => {
    const p = load();
    setPrefs(p);
    apply(p);
  }, []);
  const save = (next: Prefs) => {
    setPrefs(next);
    localStorage.setItem(KEY, JSON.stringify(next));
    apply(next);
  };
  return (
    <div className="a11y-prefs">
      <button type="button" className="icon-btn" aria-expanded={open} aria-controls="a11y-panel" title="Accessibility" onClick={() => setOpen((v) => !v)}>
        <span className="sr-only">Accessibility options</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4" r="2" fill="currentColor" stroke="none" /><path d="M12 8v4m0 0 4 8M12 12 8 20M6 10h12" /></svg>
      </button>
      {open && (
        <div id="a11y-panel" className="a11y-panel card" role="dialog" aria-label="Accessibility preferences">
          <label className="check"><input type="checkbox" checked={prefs.largeText} onChange={(e) => save({ ...prefs, largeText: e.target.checked })} /> Larger text</label>
          <label className="check"><input type="checkbox" checked={prefs.highContrast} onChange={(e) => save({ ...prefs, highContrast: e.target.checked })} /> Higher contrast</label>
          <label className="check"><input type="checkbox" checked={prefs.reduceMotion} onChange={(e) => save({ ...prefs, reduceMotion: e.target.checked })} /> Reduce motion</label>
          <p className="muted small">Language is in the header. Voice is optional — you can report by typing.</p>
        </div>
      )}
    </div>
  );
}
