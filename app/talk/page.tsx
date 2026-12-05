"use client";
import LiveCall from "@/components/LiveCall";
import { useLang } from "@/components/Shell";
import { t } from "@/lib/i18n";

const hints = {
  en: ["How do I get a marriage certificate?", "What is the status of my reports?", "What are the biggest problems in Gariahat?", "I want to report a pothole"],
  hi: ["शादी का सर्टिफिकेट कैसे बनेगा?", "मेरी शिकायत का क्या हुआ?", "गड़ियाहाट की सबसे बड़ी समस्याएँ क्या हैं?"],
  bn: ["বিয়ের সার্টিফিকেট কীভাবে পাব?", "আমার অভিযোগের কী হল?", "বেহালার সবচেয়ে বড় সমস্যা কী?"],
};
export default function Talk() {
  const { lang } = useLang();
  return (<div className="narrow">
    <h2>{t("talk", lang)}</h2>
    <p className="muted">A live conversation: file a report, check status, support a neighbour&apos;s issue, answer a city question, or ask how to get a certificate and book a visit. Help answers use a sample pilot corpus.</p>
    <LiveCall role="citizen" lang={lang} hints={hints[lang]} />
  </div>);
}
