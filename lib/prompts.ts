/** What the voice guide says. Fixed lines, spoken from prepared clips in public/prompts. */
export const PROMPTS = {
  photo: ["Got it. A photo or short video helps. Add one, or just tap send.", "समझ गया। फ़ोटो या छोटा वीडियो मदद करेगा। जोड़िए, या सीधे भेजें दबाइए।", "বুঝেছি। একটা ছবি বা ছোট ভিডিও সাহায্য করবে। যোগ করুন, অথবা পাঠান চাপুন।"],
  ward: ["I need one more thing. Which ward is this? Tap it below, or say it again with the ward name.", "बस एक बात और। यह कौन सा वार्ड है? नीचे चुनिए, या वार्ड का नाम लेकर फिर बोलिए।", "আর একটা তথ্য দরকার। এটা কোন ওয়ার্ড? নিচে বেছে নিন, অথবা ওয়ার্ডের নাম বলে আবার বলুন।"],
  details: ["I could not make out a problem yet. Tell me what is wrong and where. For example, water is logged near the bus stop.", "मुझे अभी समस्या समझ नहीं आई। क्या गड़बड़ है और कहाँ, यह बताइए। जैसे, बस स्टॉप के पास पानी भरा है।", "আমি এখনও সমস্যাটা বুঝতে পারিনি। কী সমস্যা আর কোথায়, বলুন। যেমন, বাস স্টপের কাছে জল জমেছে।"],
  question: ["That sounds like a question. Tap Ask, and I will answer you live.", "यह एक सवाल लगता है। पूछें दबाइए, मैं तुरंत जवाब दूँगा।", "এটা একটা প্রশ্ন মনে হচ্ছে। জিজ্ঞাসা চাপুন, আমি সরাসরি উত্তর দেব।"],
  quiet: ["I did not hear anything. Tap the microphone and speak a little closer.", "मुझे कुछ सुनाई नहीं दिया। माइक दबाइए और थोड़ा पास से बोलिए।", "আমি কিছু শুনতে পাইনি। মাইক চেপে একটু কাছে থেকে বলুন।"],
} satisfies Record<string, [string, string, string]>;
export type PromptKey = keyof typeof PROMPTS;
export const LANG_INDEX = { en: 0, hi: 1, bn: 2 } as const;
