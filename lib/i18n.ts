export type UiLang = "en" | "hi" | "bn";
export const LANGS: { id: UiLang; name: string }[] = [{ id: "en", name: "English" }, { id: "hi", name: "हिन्दी" }, { id: "bn", name: "বাংলা" }];
const d = {
  heroTitle: ["Say it. It gets fixed.", "बोलिए। काम होगा।", "বলুন। কাজ হবে।"],
  heroSub: ["Report a civic problem by speaking, in your language. No app, no login.", "अपनी भाषा में बोलकर नागरिक समस्या बताइए। न ऐप, न लॉगिन।", "নিজের ভাষায় বলে নাগরিক সমস্যা জানান। অ্যাপ বা লগইন লাগবে না।"],
  report: ["Report a problem", "समस्या दर्ज करें", "সমস্যা জানান"],
  talk: ["Talk to Awaaz", "आवाज़ से बात करें", "আওয়াজের সঙ্গে কথা বলুন"],
  pulse: ["Ward Pulse", "वार्ड की नब्ज़", "ওয়ার্ডের খবর"],
  campaigns: ["Your city is asking", "शहर पूछ रहा है", "শহর জানতে চাইছে"],
  tapSpeak: ["Tap and speak", "दबाइए और बोलिए", "চেপে বলুন"],
  stop: ["Stop", "रोकें", "থামুন"],
  again: ["Record again", "फिर से रिकॉर्ड करें", "আবার রেকর্ড করুন"],
  photo: ["Add a photo", "फ़ोटो जोड़ें", "ছবি যোগ করুন"],
  severity: ["How serious is it?", "कितना गंभीर है?", "কতটা গুরুতর?"],
  ward: ["Ward", "वार्ड", "ওয়ার্ড"],
  email: ["Email for updates (optional)", "अपडेट के लिए ईमेल (वैकल्पिक)", "আপডেটের জন্য ইমেল (ঐচ্ছিক)"],
  note: ["Or type it", "या लिखिए", "অথবা লিখুন"],
  send: ["Send report", "रिपोर्ट भेजें", "রিপোর্ট পাঠান"],
  sev1: ["Minor", "मामूली", "সামান্য"], sev5: ["Dangerous", "ख़तरनाक", "বিপজ্জনক"],
  listen: ["Listen", "सुनें", "শুনুন"],
  fixedQ: ["Is it really fixed?", "क्या सच में ठीक हुआ?", "সত্যিই ঠিক হয়েছে?"],
  yes: ["Yes, fixed", "हाँ, ठीक है", "হ্যাঁ, ঠিক হয়েছে"], no: ["No, still broken", "नहीं, अभी भी ख़राब", "না, এখনও খারাপ"],
  meToo: ["Me too", "मुझे भी", "আমারও"],
  mine: ["My reports", "मेरी रिपोर्ट", "আমার রিপোর্ট"],
  top: ["Top issues now", "अभी की बड़ी समस्याएँ", "এখনকার বড় সমস্যা"],
  answer: ["Answer by voice", "बोलकर जवाब दें", "বলে উত্তর দিন"],
  consent: ["Your recording is processed by Google Gemini to create the report. Names and numbers are redacted from the stored text.", "रिपोर्ट बनाने के लिए आपकी रिकॉर्डिंग Google Gemini से प्रोसेस होती है। सहेजे गए टेक्स्ट से नाम और नंबर हटा दिए जाते हैं।", "রিপোর্ট তৈরির জন্য আপনার রেকর্ডিং Google Gemini প্রক্রিয়া করে। সংরক্ষিত লেখা থেকে নাম ও নম্বর মুছে ফেলা হয়।"],
} satisfies Record<string, [string, string, string]>;
export const t = (k: keyof typeof d, l: UiLang) => d[k][l === "hi" ? 1 : l === "bn" ? 2 : 0];
