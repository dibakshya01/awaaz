/** Says which model does the listening, understanding and speaking. */
import { Spark } from "@/components/Logo";

export default function PoweredBy({ small }: { small?: boolean }) {
  return (<span className={`pgem${small ? " sm" : ""}`}><Spark /><span>Powered by <b>Google Gemini</b></span></span>);
}
