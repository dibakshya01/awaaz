const wrap = (d: React.ReactNode) => function Icon() { return <svg viewBox="0 0 24 24" aria-hidden>{d}</svg>; };
export const CitizenIcon = wrap(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1.2-4.2 4.2-6 8-6s6.8 1.8 8 6" /></>);
export const CityIcon = wrap(<><path d="M3 21h18M5 21V10m4.7 11V10m4.6 11V10M19 21V10M3 10l9-6 9 6Z" /></>);
export const SunIcon = wrap(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>);
export const MoonIcon = wrap(<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />);
export const ArrowIcon = () => <svg className="arrow" viewBox="0 0 24 24" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
export const MicIcon = wrap(<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></>);
