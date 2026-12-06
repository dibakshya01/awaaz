/** What the voice guide says. Fixed lines, spoken from prepared clips in public/prompts. */
export const PROMPTS = {
  photo: ["Got it. A photo or short video helps. Add one, or just tap send.", "समझ गया। फ़ोटो या छोटा वीडियो मदद करेगा। जोड़िए, या सीधे भेजें दबाइए।", "বুঝেছি। একটা ছবি বা ছোট ভিডিও সাহায্য করবে। যোগ করুন, অথবা পাঠান চাপুন।"],
  ward: ["I need one more thing. Which ward is this? Tap it below, or say it again with the ward name.", "बस एक बात और। यह कौन सा वार्ड है? नीचे चुनिए, या वार्ड का नाम लेकर फिर बोलिए।", "আর একটা তথ্য দরকার। এটা কোন ওয়ার্ড? নিচে বেছে নিন, অথবা ওয়ার্ডের নাম বলে আবার বলুন।"],
  details: ["I could not make out a problem yet. Tell me what is wrong and where. For example, water is logged near the bus stop.", "मुझे अभी समस्या समझ नहीं आई। क्या गड़बड़ है और कहाँ, यह बताइए। जैसे, बस स्टॉप के पास पानी भरा है।", "আমি এখনও সমস্যাটা বুঝতে পারিনি। কী সমস্যা আর কোথায়, বলুন। যেমন, বাস স্টপের কাছে জল জমেছে।"],
  question: ["That sounds like a question. Tap Ask, and I will answer you live.", "यह एक सवाल लगता है। पूछें दबाइए, मैं तुरंत जवाब दूँगा।", "এটা একটা প্রশ্ন মনে হচ্ছে। জিজ্ঞাসা চাপুন, আমি সরাসরি উত্তর দেব।"],
  where: ["Now, where exactly is it? Share your location so the team can find the spot, or pick your ward.", "अब बताइए, यह ठीक कहाँ है? अपनी लोकेशन साझा कीजिए ताकि टीम जगह ढूँढ सके, या अपना वार्ड चुनिए।", "এবার বলুন, ঠিক কোথায়? আপনার লোকেশন শেয়ার করুন যাতে দল জায়গাটা খুঁজে পায়, অথবা ওয়ার্ড বেছে নিন।"],
  located: ["I have recorded your location. I am creating your report and sending it now.", "मैंने आपकी लोकेशन दर्ज कर ली है। अब आपकी रिपोर्ट बनाकर भेज रही हूँ।", "আপনার লোকেশন রেকর্ড করেছি। এখন আপনার রিপোর্ট তৈরি করে পাঠাচ্ছি।"],
  sending: ["All right. I am creating your report and sending it now.", "ठीक है। अब आपकी रिपोर्ट बनाकर भेज रही हूँ।", "ঠিক আছে। এখন আপনার রিপোর্ট তৈরি করে পাঠাচ্ছি।"],
  quiet: ["I did not hear anything. Hold the microphone button, speak a little closer, then let go.", "मुझे कुछ सुनाई नहीं दिया। माइक का बटन दबाए रखिए, थोड़ा पास से बोलिए, फिर छोड़ दीजिए।", "আমি কিছু শুনতে পাইনি। মাইকের বোতাম চেপে ধরে রাখুন, একটু কাছে থেকে বলুন, তারপর ছেড়ে দিন।"],
} satisfies Record<string, [string, string, string]>;
export type PromptKey = keyof typeof PROMPTS;
export const LANG_INDEX = { en: 0, hi: 1, bn: 2 } as const;
