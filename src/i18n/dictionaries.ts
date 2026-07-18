// User-facing strings live here from day one (en + hi). UI language toggle
// ships in a later milestone; components take a dict so wiring stays trivial.
// SAFETY: copy must say "supports/complements", never "treats/cures".

export type Lang = "en" | "hi";

const en = {
  brand: "ShantiiAI",
  tagline: "Yoga guidance that supports your everyday health",
  home: {
    blurb:
      "Tell us what's troubling you — back pain, poor sleep, stress — and get a therapist-vetted yoga routine, personalised with safety checks for your body. Yoga supports wellbeing; it does not replace medical care.",
    cta: "Get started",
  },
  login: {
    title: "Welcome to ShantiiAI",
    phoneLabel: "Mobile number",
    phonePlaceholder: "10-digit mobile number",
    sendOtp: "Send OTP",
    otpLabel: "Enter the 6-digit OTP",
    otpSentTo: "OTP sent to",
    verify: "Verify & continue",
    resend: "Resend OTP",
    changeNumber: "Change number",
    errors: {
      invalidPhone: "Please enter a valid 10-digit Indian mobile number.",
      cooldown: "Please wait a few seconds before requesting another OTP.",
      invalidOtp: "That OTP didn't match. Please try again.",
      generic: "Something went wrong. Please try again.",
    },
  },
  intake: {
    title: "Tell us about yourself",
    subtitle:
      "60 seconds. This helps us keep every suggestion safe for your body.",
    steps: { basics: "Basics", health: "Health", consent: "Consent" },
    ageBand: "Your age group",
    ageBands: {
      UNDER_18: "13–17",
      A18_30: "18–30",
      A31_45: "31–45",
      A46_60: "46–60",
      ABOVE_60: "60+",
    },
    sex: "Sex (optional)",
    sexes: {
      MALE: "Male",
      FEMALE: "Female",
      OTHER: "Other",
      PREFER_NOT_TO_SAY: "Prefer not to say",
    },
    experience: "Yoga experience",
    experiences: {
      BEGINNER: "Beginner",
      INTERMEDIATE: "Intermediate",
      ADVANCED: "Advanced",
    },
    injuries: "Any current injuries? (select all that apply)",
    injuryAreas: {
      NECK: "Neck",
      SHOULDER: "Shoulder",
      LOWER_BACK: "Lower back",
      KNEE: "Knee",
      WRIST: "Wrist",
      HIP: "Hip",
      ANKLE: "Ankle",
    },
    noInjuries: "None",
    flags: "Do any of these apply to you?",
    hypertension: "High blood pressure",
    heartCondition: "Heart condition",
    glaucoma: "Glaucoma (eye pressure)",
    recentSurgery: "Surgery in the last 6 months",
    surgeryNote: "What surgery? (briefly)",
    pregnancy: "Currently pregnant",
    trimester: "Trimester",
    otherConditions: "Anything else we should know? (optional)",
    age13Confirm: "I confirm I am 13 years of age or older.",
    healthConsent:
      "I consent to ShantiiAI processing my health information to personalise yoga suggestions. Yoga supports wellbeing; it does not replace medical care.",
    back: "Back",
    next: "Next",
    submit: "Finish",
    errors: {
      ageBandRequired: "Please select your age group.",
      trimesterRequired: "Please select your trimester.",
      consentRequired: "Both confirmations are required to continue.",
      generic: "Could not save. Please try again.",
    },
  },
  dashboard: {
    title: "Namaste",
    intakeDone: "Your health profile is set up.",
    comingSoon:
      "Chat-based yoga guidance is coming next. Your profile ensures every suggestion is filtered for your safety.",
    startChat: "Start chatting 🧘",
    myRoutines: "My routines 🔥",
    signOut: "Sign out",
  },
  escalation: {
    // Wrapper lines around the rule's own message (rule messages are authored
    // per-rule in the admin panel)
    seeDoctorPrefix: "Before we suggest anything, one important note:",
    urgentPrefix: "⚠️ This needs prompt medical attention:",
    blockPrefix: "⚠️ We can't offer yoga suggestions for this:",
    seeDoctorSuffix:
      "Once a doctor has cleared you, we'd be glad to support your practice.",
    disclaimer: "ShantiiAI supports wellbeing; it does not replace medical care.",
  },
  extract: {
    clarify:
      "Just to make sure we point you to the right routine — which of these sounds closest to what you're experiencing?",
    unsupported:
      "We don't have a vetted routine for that yet — we only suggest practices our therapists have reviewed. Right now we can support:",
    unsupportedFooter: "If one of these fits, tell us more about it.",
  },
  chat: {
    title: "ShantiiAI",
    placeholder: "Tell us what's troubling you… (English/Hindi/Hinglish)",
    followupPlaceholder: "Ask anything about your routine…",
    send: "Send",
    newChat: "New conversation",
    protocolIntro:
      "Here is your therapist-vetted routine. Move gently, and ask me anything about it below.",
    excludedNote: (n: number) =>
      `${n} practice${n === 1 ? " was" : "s were"} left out of your routine based on your health profile — your safety comes first.`,
    steps: "Steps",
    precautions: "Precautions",
    perWeek: "Frequency",
    mins: "min",
    thinking: "Thinking…",
    greeting:
      "Namaste 🙏 Tell me what's troubling you — back pain, poor sleep, stress — and I'll find a therapist-vetted routine that supports you.",
    startRoutine: "Start this routine",
    routineStarted: "Routine started ✓ — track it in",
    myRoutines: "My routines",
  },
  routine: {
    title: "Your routines",
    empty: "No routine yet. Start one from a chat recommendation.",
    goChat: "Find a routine",
    streak: (n: number) => `${n}-day streak`,
    todayDone: "Practiced today ✓",
    logToday: "Log today's practice",
    totalSessions: (n: number) => `${n} session${n === 1 ? "" : "s"} total`,
    paused: "Paused",
    pausedNote:
      "This routine is paused for your safety. Answer the check-in below, or resume when you're ready.",
    durationLabel: "How long did you practice? (minutes)",
    feedbackLabel: "How did it feel?",
    feedback: {
      TOO_EASY: "Too easy",
      JUST_RIGHT: "Just right",
      TOO_HARD: "Too hard",
      FELT_PAIN: "I felt pain",
    },
    painLabel: "Pain level right now (0 = none, 10 = worst)",
    save: "Save session",
    cancel: "Cancel",
    checkInTitle: "Quick check-in",
    checkInBetter: "Feeling better",
    checkInSame: "About the same",
    checkInWorse: "Worse",
    checkInWorseNote:
      "Please pause your practice and consult a doctor before continuing. ShantiiAI supports wellbeing; it does not replace medical care.",
    checkInBetterNote: "Glad to hear it! Your routine is active again — go gently.",
    resume: "Resume routine",
    discontinue: "Stop this routine",
    confirmDiscontinue: "Confirm stop",
  },
};

export type Dict = typeof en;

const hi: Dict = {
  brand: "ShantiiAI",
  tagline: "योग मार्गदर्शन जो आपके रोज़मर्रा के स्वास्थ्य को सहारा दे",
  home: {
    blurb:
      "बताइए क्या परेशानी है — कमर दर्द, नींद की समस्या, तनाव — और पाइए थेरेपिस्ट-जाँचा योग रूटीन, आपके शरीर की सुरक्षा जाँच के साथ। योग सेहत को सहारा देता है; यह चिकित्सा का विकल्प नहीं है।",
    cta: "शुरू करें",
  },
  login: {
    title: "ShantiiAI में आपका स्वागत है",
    phoneLabel: "मोबाइल नंबर",
    phonePlaceholder: "10 अंकों का मोबाइल नंबर",
    sendOtp: "OTP भेजें",
    otpLabel: "6 अंकों का OTP डालें",
    otpSentTo: "OTP भेजा गया",
    verify: "सत्यापित करें और आगे बढ़ें",
    resend: "OTP दोबारा भेजें",
    changeNumber: "नंबर बदलें",
    errors: {
      invalidPhone: "कृपया सही 10 अंकों का भारतीय मोबाइल नंबर डालें।",
      cooldown: "कृपया दोबारा OTP माँगने से पहले कुछ सेकंड रुकें।",
      invalidOtp: "OTP सही नहीं है। कृपया फिर से कोशिश करें।",
      generic: "कुछ गड़बड़ हो गई। कृपया फिर से कोशिश करें।",
    },
  },
  intake: {
    title: "अपने बारे में बताएं",
    subtitle: "सिर्फ़ 60 सेकंड। इससे हर सुझाव आपके शरीर के लिए सुरक्षित रहता है।",
    steps: { basics: "मूल जानकारी", health: "स्वास्थ्य", consent: "सहमति" },
    ageBand: "आपकी आयु",
    ageBands: {
      UNDER_18: "13–17",
      A18_30: "18–30",
      A31_45: "31–45",
      A46_60: "46–60",
      ABOVE_60: "60+",
    },
    sex: "लिंग (वैकल्पिक)",
    sexes: {
      MALE: "पुरुष",
      FEMALE: "महिला",
      OTHER: "अन्य",
      PREFER_NOT_TO_SAY: "नहीं बताना चाहते",
    },
    experience: "योग का अनुभव",
    experiences: {
      BEGINNER: "शुरुआती",
      INTERMEDIATE: "मध्यम",
      ADVANCED: "उन्नत",
    },
    injuries: "कोई मौजूदा चोट? (जो लागू हों चुनें)",
    injuryAreas: {
      NECK: "गर्दन",
      SHOULDER: "कंधा",
      LOWER_BACK: "कमर",
      KNEE: "घुटना",
      WRIST: "कलाई",
      HIP: "कूल्हा",
      ANKLE: "टखना",
    },
    noInjuries: "कोई नहीं",
    flags: "क्या इनमें से कुछ आप पर लागू होता है?",
    hypertension: "उच्च रक्तचाप (हाई BP)",
    heartCondition: "हृदय संबंधी समस्या",
    glaucoma: "ग्लूकोमा (आँखों का दबाव)",
    recentSurgery: "पिछले 6 महीनों में सर्जरी",
    surgeryNote: "कौन सी सर्जरी? (संक्षेप में)",
    pregnancy: "अभी गर्भवती हैं",
    trimester: "तिमाही",
    otherConditions: "और कुछ जो हमें पता होना चाहिए? (वैकल्पिक)",
    age13Confirm: "मैं पुष्टि करता/करती हूँ कि मेरी आयु 13 वर्ष या अधिक है।",
    healthConsent:
      "मैं ShantiiAI को योग सुझाव व्यक्तिगत बनाने के लिए अपनी स्वास्थ्य जानकारी के उपयोग की सहमति देता/देती हूँ। योग सेहत को सहारा देता है; यह चिकित्सा का विकल्प नहीं है।",
    back: "पीछे",
    next: "आगे",
    submit: "पूरा करें",
    errors: {
      ageBandRequired: "कृपया अपनी आयु चुनें।",
      trimesterRequired: "कृपया तिमाही चुनें।",
      consentRequired: "आगे बढ़ने के लिए दोनों पुष्टियाँ आवश्यक हैं।",
      generic: "सहेजा नहीं जा सका। कृपया फिर से कोशिश करें।",
    },
  },
  dashboard: {
    title: "नमस्ते",
    intakeDone: "आपकी स्वास्थ्य प्रोफ़ाइल तैयार है।",
    comingSoon:
      "चैट आधारित योग मार्गदर्शन जल्द आ रहा है। आपकी प्रोफ़ाइल हर सुझाव को आपकी सुरक्षा के लिए फ़िल्टर करती है।",
    startChat: "चैट शुरू करें 🧘",
    myRoutines: "मेरे रूटीन 🔥",
    signOut: "साइन आउट",
  },
  escalation: {
    seeDoctorPrefix: "कुछ भी सुझाने से पहले, एक ज़रूरी बात:",
    urgentPrefix: "⚠️ इसमें शीघ्र चिकित्सा सहायता की आवश्यकता है:",
    blockPrefix: "⚠️ इसके लिए हम योग सुझाव नहीं दे सकते:",
    seeDoctorSuffix:
      "डॉक्टर की अनुमति मिलने के बाद, हम आपके अभ्यास में सहयोग करने के लिए तैयार हैं।",
    disclaimer: "ShantiiAI सेहत को सहारा देता है; यह चिकित्सा का विकल्प नहीं है।",
  },
  extract: {
    clarify:
      "सही रूटीन तक पहुँचाने के लिए — इनमें से कौन सा आपकी स्थिति के सबसे करीब लगता है?",
    unsupported:
      "इसके लिए अभी हमारे पास विशेषज्ञ-समीक्षित रूटीन नहीं है — हम केवल वही सुझाते हैं जो हमारे थेरेपिस्ट ने जाँचा हो। अभी हम इनमें सहयोग कर सकते हैं:",
    unsupportedFooter: "अगर इनमें से कोई मिलता-जुलता है, तो हमें और बताएं।",
  },
  chat: {
    title: "ShantiiAI",
    placeholder: "बताएं क्या परेशानी है… (हिंदी/English/Hinglish)",
    followupPlaceholder: "अपने रूटीन के बारे में कुछ भी पूछें…",
    send: "भेजें",
    newChat: "नई बातचीत",
    protocolIntro:
      "यह रहा आपका थेरेपिस्ट-जाँचा रूटीन। धीरे-धीरे अभ्यास करें, और नीचे इसके बारे में कुछ भी पूछें।",
    excludedNote: (n: number) =>
      `आपकी स्वास्थ्य प्रोफ़ाइल के आधार पर ${n} अभ्यास रूटीन से हटाए गए — आपकी सुरक्षा सबसे पहले।`,
    steps: "चरण",
    precautions: "सावधानियाँ",
    perWeek: "आवृत्ति",
    mins: "मिनट",
    thinking: "सोच रहे हैं…",
    greeting:
      "नमस्ते 🙏 बताइए क्या परेशानी है — कमर दर्द, नींद की समस्या, तनाव — हम आपके लिए थेरेपिस्ट-जाँचा रूटीन खोजेंगे।",
    startRoutine: "यह रूटीन शुरू करें",
    routineStarted: "रूटीन शुरू हो गया ✓ — देखें",
    myRoutines: "मेरे रूटीन",
  },
  routine: {
    title: "आपके रूटीन",
    empty: "अभी कोई रूटीन नहीं। चैट सुझाव से एक शुरू करें।",
    goChat: "रूटीन खोजें",
    streak: (n: number) => `${n} दिन की स्ट्रीक`,
    todayDone: "आज अभ्यास हो गया ✓",
    logToday: "आज का अभ्यास दर्ज करें",
    totalSessions: (n: number) => `कुल ${n} सत्र`,
    paused: "रोका गया",
    pausedNote:
      "आपकी सुरक्षा के लिए यह रूटीन रोका गया है। नीचे चेक-इन का जवाब दें, या तैयार होने पर फिर शुरू करें।",
    durationLabel: "कितनी देर अभ्यास किया? (मिनट)",
    feedbackLabel: "कैसा लगा?",
    feedback: {
      TOO_EASY: "बहुत आसान",
      JUST_RIGHT: "बिल्कुल सही",
      TOO_HARD: "बहुत कठिन",
      FELT_PAIN: "दर्द हुआ",
    },
    painLabel: "अभी दर्द कितना है (0 = बिल्कुल नहीं, 10 = बहुत ज़्यादा)",
    save: "सत्र सहेजें",
    cancel: "रद्द करें",
    checkInTitle: "छोटा चेक-इन",
    checkInBetter: "बेहतर महसूस हो रहा है",
    checkInSame: "लगभग वैसा ही",
    checkInWorse: "और खराब",
    checkInWorseNote:
      "कृपया अभ्यास रोकें और आगे बढ़ने से पहले डॉक्टर से सलाह लें। ShantiiAI सेहत को सहारा देता है; यह चिकित्सा का विकल्प नहीं है।",
    checkInBetterNote: "यह सुनकर अच्छा लगा! आपका रूटीन फिर सक्रिय है — धीरे-धीरे करें।",
    resume: "रूटीन फिर शुरू करें",
    discontinue: "यह रूटीन बंद करें",
    confirmDiscontinue: "बंद करने की पुष्टि करें",
  },
};

const dictionaries: Record<Lang, Dict> = { en, hi };

export function getDictionary(lang: Lang = "en"): Dict {
  return dictionaries[lang] ?? dictionaries.en;
}
