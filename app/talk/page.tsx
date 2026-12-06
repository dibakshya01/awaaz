"use client";
import PoweredBy from "@/components/PoweredBy";
import { useEffect, useState } from "react";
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
  const [ask, setAsk] = useState("");
  useEffect(() => { const q = sessionStorage.getItem("awaaz_ask"); if (q) { setAsk(q.slice(0, 200)); setTimeout(() => sessionStorage.removeItem("awaaz_ask"), 500); } }, []);
  return (<div className="narrow talk2">
    <h2 className="hgem">{t("talk", lang)}<PoweredBy small /></h2>
    <p className="lede2">A live conversation, both ways. Ask, check, support or report, just by speaking.</p>
    <LiveCall panel role="citizen" lang={lang} who="talk" hints={hints[lang]} ask={ask} />
  </div>);
}
