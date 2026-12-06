/** Says which model does the listening, understanding and speaking. The mark is a plain four-point spark, not Google's artwork. */
import { useId } from "react";

export default function PoweredBy({ small }: { small?: boolean }) {
  const id = useId();
  return (<span className={`pgem${small ? " sm" : ""}`}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id={id} x1="0" y1="24" x2="24" y2="0"><stop offset="0" stopColor="#4285f4" /><stop offset=".5" stopColor="#9b72cb" /><stop offset="1" stopColor="#d96570" /></linearGradient></defs>
      <path fill={`url(#${id})`} d="M12 1.5c.6 5.700 4.800 9.900 10.500 10.500-5.700.6-9.900 4.800-10.500 10.500C11.400 16.800 7.200 12.600 1.500 12 7.200 11.400 11.400 7.200 12 1.500Z" /></svg>
    <span>Powered by <b>Google Gemini</b></span>
  </span>);
}
