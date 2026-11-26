import type { SupportedLanguage } from '../types';

export const PRACTICE_CATEGORIES = [
  'Tenancy & Rent',
  'Consumer Disputes',
  'Employment & Wages',
  'Family & Domestic',
  'Cyber Fraud & IT',
  'Criminal & Urgent Rights',
  'Civil & Property',
] as const;

export const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  en: 'English',
  hi: 'हिंदी',
  mr: 'मराठी',
  te: 'తెలుగు',
};

export interface TranslationBundle {
  brand: string;
  citizenTabGuidance: string;
  citizenTabLawyers: string;
  citizenTabBookings: string;
  lawyerTabRequests: string;
  lawyerTabSlots: string;
  lawyerTabProfile: string;
  adminTabVerify: string;
  adminTabKnowledge: string;
  adminTabWeights: string;
  adminTabOverview: string;
  signOut: string;
  accountAction: string;
  heroTitle: string;
  heroSubtitle: string;
  micStart: string;
  micRecording: string;
  micTranscribing: string;
  inputPlaceholder: string;
  submitQuestion: string;
  analyzingQuestion: string;
  quickExamples: string;
  clarificationTitle: string;
  clarificationHint: string;
  submitClarification: string;
  urgentBannerTitle: string;
  urgentHelplines: string;
  listenAloud: string;
  stopListening: string;
  generatingAudio: string;
  explanationHeading: string;
  factsHeading: string;
  nextStepsHeading: string;
  checklistHeading: string;
  citationsHeading: string;
  uncertaintyHeading: string;
  findLawyersCta: string;
  queryHistoryHeading: string;
  noHistory: string;
  lawyerDirectoryTitle: string;
  lawyerDirectorySubtitle: string;
  filterPracticeArea: string;
  filterLanguage: string;
  filterCity: string;
  filterBudget: string;
  matchScoreLabel: string;
  showBreakdown: string;
  hideBreakdown: string;
  bookConsultation: string;
  noLawyersMatch: string;
  consentCheckboxLabel: string;
  confirmBooking: string;
  bookingsTitle: string;
  noBookings: string;
  acceptReschedule: string;
  rejectReschedule: string;
  cancelBooking: string;
  markCompleted: string;
}

export const TRANSLATIONS: Record<SupportedLanguage, TranslationBundle> = {
  en: {
    brand: 'NyayaVoice',
    citizenTabGuidance: 'Voice Assistant',
    citizenTabLawyers: 'Find Lawyers',
    citizenTabBookings: 'Consultations',
    lawyerTabRequests: 'Client Requests',
    lawyerTabSlots: 'Schedule Slots',
    lawyerTabProfile: 'Advocate Profile',
    adminTabVerify: 'Verification',
    adminTabKnowledge: 'Knowledge Base',
    adminTabWeights: 'Ranking Weights',
    adminTabOverview: 'Governance Audit',
    signOut: 'Sign Out',
    accountAction: 'Account / Switch',
    heroTitle: 'Citizen Voice Assistant for Indian Legal Rights.',
    heroSubtitle:
      'Speak or write in English, Hindi, Marathi, or Telugu. Get source-cited legal guidance, a document checklist, and budget-aware recommendations for verified lawyers.',
    micStart: 'Speak Your Issue',
    micRecording: 'Listening — Tap to Stop',
    micTranscribing: 'Transcribing voice...',
    inputPlaceholder:
      'Describe your situation (e.g., landlord withholding ₹40,000 security deposit, unpaid salary, or online product refund denied)...',
    submitQuestion: 'Get Cited Guidance',
    analyzingQuestion: 'Retrieving legal sources...',
    quickExamples: 'Sample situations',
    clarificationTitle: 'A few quick details will improve accuracy',
    clarificationHint: 'Answer below so we can retrieve the exact statutory provisions for your situation.',
    submitClarification: 'Update Guidance',
    urgentBannerTitle: 'Urgent Legal Attention Recommended',
    urgentHelplines: 'Emergency Helplines: Police 112 · Women 181 · Cyber Fraud 1930 · Free Legal Aid (NALSA) 15100',
    listenAloud: 'Listen Aloud',
    stopListening: 'Stop Audio',
    generatingAudio: 'Preparing audio...',
    explanationHeading: 'Legal Information & Summary',
    factsHeading: 'Key Facts Identified',
    nextStepsHeading: 'Recommended Next Steps',
    checklistHeading: 'Document Checklist',
    citationsHeading: 'Verified Legal Sources Cited',
    uncertaintyHeading: 'Scope & Limitations',
    findLawyersCta: 'Find Recommended Lawyers for This Issue',
    queryHistoryHeading: 'Previous Questions',
    noHistory: 'Your asked legal questions and document checklists will appear here.',
    lawyerDirectoryTitle: 'Budget-Aware Lawyer Recommendations',
    lawyerDirectorySubtitle:
      'Verified advocates ranked transparently using practice fit, your consultation budget, language fluency, slot availability, and location.',
    filterPracticeArea: 'Practice Area',
    filterLanguage: 'Language',
    filterCity: 'City',
    filterBudget: 'Max Fee (₹)',
    matchScoreLabel: 'Match Score',
    showBreakdown: 'Score Breakdown',
    hideBreakdown: 'Hide Breakdown',
    bookConsultation: 'Book Consultation',
    noLawyersMatch: 'No verified lawyers match all active filters. Try widening the language or practice area filter.',
    consentCheckboxLabel:
      'I consent to share my AI-generated case summary with this lawyer to prepare for the consultation.',
    confirmBooking: 'Send Consultation Request',
    bookingsTitle: 'Consultation Requests & Bookings',
    noBookings: 'No consultation bookings yet. Use Find Lawyers to book a verified advocate.',
    acceptReschedule: 'Accept New Slot',
    rejectReschedule: 'Decline & Search Again',
    cancelBooking: 'Cancel Request',
    markCompleted: 'Mark Completed',
  },
  hi: {
    brand: 'NyayaVoice',
    citizenTabGuidance: 'वॉयस असिस्टेंट',
    citizenTabLawyers: 'वकील खोजें',
    citizenTabBookings: 'परामर्श बुकिंग',
    lawyerTabRequests: 'क्लाइंट अनुरोध',
    lawyerTabSlots: 'उपलब्ध समय',
    lawyerTabProfile: 'वकील प्रोफ़ाइल',
    adminTabVerify: 'वकील सत्यापन',
    adminTabKnowledge: 'कानूनी स्रोत',
    adminTabWeights: 'रैंकिंग नियम',
    adminTabOverview: 'ऑडिट सारांश',
    signOut: 'लॉग आउट',
    accountAction: 'खाता बदलें',
    heroTitle: 'नागरिकों के लिए बहुभाषी कानूनी वॉयस असिस्टेंट।',
    heroSubtitle:
      'अंग्रेज़ी, हिंदी, मराठी या तेलुगु में बोलकर या लिखकर अपनी समस्या बताएं। प्रमाणित कानून स्रोतों के साथ अगले कदम, दस्तावेज़ सूची और बजट अनुसार वकील पाएं।',
    micStart: 'बोलकर बताएं',
    micRecording: 'सुन रहे हैं — रोकने के लिए दबाएं',
    micTranscribing: 'आवाज़ को लिखा जा रहा है...',
    inputPlaceholder:
      'अपनी समस्या लिखें (जैसे: मकान मालिक सिक्योरिटी डिपॉजिट वापस नहीं कर रहा, वेतन बकाया है, या ऑनलाइन सामान का रिफंड नहीं मिला)...',
    submitQuestion: 'कानूनी जानकारी पाएं',
    analyzingQuestion: 'कानूनी स्रोत खोजे जा रहे हैं...',
    quickExamples: 'उदाहरण प्रश्न',
    clarificationTitle: 'सटीक जानकारी के लिए कुछ अतिरिक्त विवरण',
    clarificationHint: 'कृपया नीचे दिए गए प्रश्नों का उत्तर दें ताकि सही धाराएं बताई जा सकें।',
    submitClarification: 'मार्गदर्शन अपडेट करें',
    urgentBannerTitle: 'तत्काल कानूनी सहायता की सलाह',
    urgentHelplines: 'आपातकालीन हेल्पलाइन: पुलिस 112 · महिला हेल्पलाइन 181 · साइबर धोखाधड़ी 1930 · निःशुल्क कानूनी सहायता 15100',
    listenAloud: 'सुनें (ऑडियो)',
    stopListening: 'ऑडियो रोकें',
    generatingAudio: 'ऑडियो तैयार हो रहा है...',
    explanationHeading: 'सरल कानूनी जानकारी',
    factsHeading: 'पहचाने गए मुख्य तथ्य',
    nextStepsHeading: 'अगले आवश्यक कदम',
    checklistHeading: 'ज़रूरी दस्तावेज़ सूची',
    citationsHeading: 'उद्धृत कानूनी स्रोत और धाराएं',
    uncertaintyHeading: 'सीमाएं और अस्वीकरण',
    findLawyersCta: 'इस मामले के लिए उपयुक्त वकील खोजें',
    queryHistoryHeading: 'पिछले प्रश्न',
    noHistory: 'आपके द्वारा पूछे गए प्रश्न और दस्तावेज़ सूची यहाँ दिखाई देगी।',
    lawyerDirectoryTitle: 'बजट और आवश्यकता के अनुसार वकील सुझाव',
    lawyerDirectorySubtitle:
      'केवल एडमिन द्वारा सत्यापित वकील, पारदर्शी स्कोर (क्षेत्र, फीस, भाषा, उपलब्धता और शहर) के आधार पर रैंक किए गए।',
    filterPracticeArea: 'कानूनी क्षेत्र',
    filterLanguage: 'भाषा',
    filterCity: 'शहर',
    filterBudget: 'अधिकतम फीस (₹)',
    matchScoreLabel: 'मैच स्कोर',
    showBreakdown: 'स्कोर विवरण देखें',
    hideBreakdown: 'विवरण छुपाएं',
    bookConsultation: 'परामर्श बुक करें',
    noLawyersMatch: 'इन फ़िल्टर के अनुसार कोई सत्यापित वकील नहीं मिला। कृपया भाषा या क्षेत्र बदलें।',
    consentCheckboxLabel:
      'मैं परामर्श की तैयारी के लिए अपना AI केस सारांश इस वकील के साथ साझा करने की सहमति देता/देती हूँ।',
    confirmBooking: 'परामर्श अनुरोध भेजें',
    bookingsTitle: 'परामर्श अनुरोध और स्थिति',
    noBookings: 'अभी कोई बुकिंग नहीं है। वकील खोजें टैब से सत्यापित वकील चुनें।',
    acceptReschedule: 'नया समय स्वीकार करें',
    rejectReschedule: 'अस्वीकार करें और नया वकील देखें',
    cancelBooking: 'अनुरोध रद्द करें',
    markCompleted: 'परामर्श पूर्ण चिह्नित करें',
  },
  mr: {
    brand: 'NyayaVoice',
    citizenTabGuidance: 'व्हॉइस असिस्टंट',
    citizenTabLawyers: 'वकील शोधा',
    citizenTabBookings: 'सल्लामसलत बुकिंग',
    lawyerTabRequests: 'अशील विनंत्या',
    lawyerTabSlots: 'वेळापत्रक',
    lawyerTabProfile: 'वकील प्रोफाइल',
    adminTabVerify: 'वकील पडताळणी',
    adminTabKnowledge: 'कायदे संग्रह',
    adminTabWeights: 'रँकिंग नियम',
    adminTabOverview: 'ऑडिट आढावा',
    signOut: 'बाहेर पडा',
    accountAction: 'खाते बदला',
    heroTitle: 'नागरिकांसाठी बहुभाषिक कायदेशीर व्हॉइस असिस्टंट.',
    heroSubtitle:
      'इंग्रजी, हिंदी, मराठी किंवा तेलुगुमध्ये बोलून किंवा लिहून तुमची समस्या सांगा. प्रमाणित कायदे संदर्भांसह पुढील पावले, कागदपत्र यादी आणि बजेटनुसार वकील मिळवा.',
    micStart: 'बोलून सांगा',
    micRecording: 'ऐकत आहोत — थांबवण्यासाठी दाबा',
    micTranscribing: 'आवाज मजकुरात रूपांतरित होत आहे...',
    inputPlaceholder:
      'तुमची समस्या लिहा (उदा. घरमालकाने सिक्युरिटी डिपॉझिट परत दिले नाही, पगार थकला आहे, किंवा ऑनलाइन वस्तूचा परतावा नाकारला)...',
    submitQuestion: 'कायदेशीर माहिती मिळवा',
    analyzingQuestion: 'कायदे संदर्भ शोधत आहोत...',
    quickExamples: 'नमुना प्रकरणे',
    clarificationTitle: 'अचूक माहितीसाठी थोडा अधिक तपशील',
    clarificationHint: 'योग्य कलमे शोधण्यासाठी कृपया खालील प्रश्नांची उत्तरे द्या.',
    submitClarification: 'मार्गदर्शन अद्ययावत करा',
    urgentBannerTitle: 'तातडीच्या कायदेशीर मदतीची शिफारस',
    urgentHelplines: 'तातडीची मदत: पोलीस 112 · महिला हेल्पलाइन 181 · सायबर फसवणूक 1930 · मोफत कायदेशीर मदत 15100',
    listenAloud: 'ऐका (ऑडिओ)',
    stopListening: 'ऑडिओ थांबवा',
    generatingAudio: 'ऑडिओ तयार होत आहे...',
    explanationHeading: 'सोपी कायदेशीर माहिती',
    factsHeading: 'ओळखलेले मुख्य मुद्दे',
    nextStepsHeading: 'पुढील आवश्यक पावले',
    checklistHeading: 'आवश्यक कागदपत्र यादी',
    citationsHeading: 'उद्धृत केलेले कायदेशीर संदर्भ',
    uncertaintyHeading: 'मर्यादा व सूचना',
    findLawyersCta: 'या प्रकरणासाठी योग्य वकील शोधा',
    queryHistoryHeading: 'मागील प्रश्न',
    noHistory: 'तुम्ही विचारलेले प्रश्न आणि कागदपत्र यादी येथे दिसेल.',
    lawyerDirectoryTitle: 'बजेट आणि भाषेनुसार वकील शिफारसी',
    lawyerDirectorySubtitle:
      'अॅडमिनने पडताळलेले वकील पारदर्शक गुणांनुसार (क्षेत्र, फी, भाषा, उपलब्धता आणि शहर) क्रमवारीत.',
    filterPracticeArea: 'कायदेशीर क्षेत्र',
    filterLanguage: 'भाषा',
    filterCity: 'शहर',
    filterBudget: 'कमाल फी (₹)',
    matchScoreLabel: 'मॅच स्कोअर',
    showBreakdown: 'स्कोअर तपशील पहा',
    hideBreakdown: 'तपशील लपवा',
    bookConsultation: 'सल्लामसलत बुक करा',
    noLawyersMatch: 'या फिल्टरनुसार कोणताही पडताळलेला वकील सापडला नाही.',
    consentCheckboxLabel:
      'सल्लामसलतीच्या तयारीसाठी माझा AI केस सारांश या वकिलासोबत शेअर करण्यास माझी संमती आहे.',
    confirmBooking: 'विनंती पाठवा',
    bookingsTitle: 'सल्लामसलत विनंत्या आणि स्थिती',
    noBookings: 'अद्याप कोणतेही बुकिंग नाही. वकील शोधा मधून वकील निवडा.',
    acceptReschedule: 'नवीन वेळ स्वीकारा',
    rejectReschedule: 'नाकारा आणि दुसरा वकील पहा',
    cancelBooking: 'विनंती रद्द करा',
    markCompleted: 'सल्लामसलत पूर्ण नोंदवा',
  },
  te: {
    brand: 'NyayaVoice',
    citizenTabGuidance: 'వాయిస్ అసిస్టెంట్',
    citizenTabLawyers: 'న్యాయవాదులను వెతకండి',
    citizenTabBookings: 'కన్సల్టేషన్లు',
    lawyerTabRequests: 'క్లయింట్ అభ్యర్థనలు',
    lawyerTabSlots: 'సమయ స్లాట్లు',
    lawyerTabProfile: 'న్యాయవాది ప్రొఫైల్',
    adminTabVerify: 'ధృవీకరణ',
    adminTabKnowledge: 'చట్టాల సమాచారం',
    adminTabWeights: 'ర్యాంకింగ్ నియమాలు',
    adminTabOverview: 'ఆడిట్ సారాంశం',
    signOut: 'లాగ్ అవుట్',
    accountAction: 'ఖాతా మార్చండి',
    heroTitle: 'పౌరుల కోసం బహుభాషా న్యాయ వాయిస్ అసిస్టెంట్.',
    heroSubtitle:
      'ఇంగ్లీష్, హిందీ, మరాఠీ లేదా తెలుగులో మాట్లాడి లేదా టైప్ చేసి మీ సమస్యను చెప్పండి. చట్టపరమైన ఆధారాలు, డాక్యుమెంట్ చెక్‌లిస్ట్ మరియు బడ్జెట్‌కు తగిన న్యాయవాదులను పొందండి.',
    micStart: 'మాట్లాడి చెప్పండి',
    micRecording: 'వింటున్నాము — ఆపడానికి నొక్కండి',
    micTranscribing: 'వాయిస్ టెక్స్ట్‌గా మారుతోంది...',
    inputPlaceholder:
      'మీ సమస్యను వివరించండి (ఉదా. ఇంటి యజమాని సెక్యూరిటీ డిపాజిట్ ఇవ్వడం లేదు, జీతం బకాయి ఉంది, లేదా ఆన్‌లైన్ రిఫండ్ తిరస్కరించారు)...',
    submitQuestion: 'న్యాయ సమాచారం పొందండి',
    analyzingQuestion: 'చట్టపరమైన ఆధారాలు వెతుకుతున్నాము...',
    quickExamples: 'ఉదాహరణ సమస్యలు',
    clarificationTitle: 'ఖచ్చితమైన సమాచారం కోసం మరికొన్ని వివరాలు',
    clarificationHint: 'సరైన చట్టపరమైన సెక్షన్లు చూపడానికి దయచేసి క్రింది వివరాలను ఇవ్వండి.',
    submitClarification: 'సమాచారం అప్‌డేట్ చేయండి',
    urgentBannerTitle: 'తక్షణ న్యాయ సహాయం అవసరం',
    urgentHelplines: 'అత్యవసర హెల్ప్‌లైన్లు: పోలీస్ 112 · మహిళా 181 · సైబర్ ఫ్రాడ్ 1930 · ఉచిత న్యాయ సహాయం 15100',
    listenAloud: 'వినండి (ఆడియో)',
    stopListening: 'ఆడియో ఆపండి',
    generatingAudio: 'ఆడియో సిద్ధమవుతోంది...',
    explanationHeading: 'సరళమైన న్యాయ సమాచారం',
    factsHeading: 'గుర్తించిన ముఖ్య విషయాలు',
    nextStepsHeading: 'తదుపరి చర్యలు',
    checklistHeading: 'అవసరమైన డాక్యుమెంట్ల జాబితా',
    citationsHeading: 'ఉదహరించిన చట్టపరమైన ఆధారాలు',
    uncertaintyHeading: 'పరిమితులు మరియు గమనిక',
    findLawyersCta: 'ఈ సమస్యకు తగిన న్యాయవాదిని వెతకండి',
    queryHistoryHeading: 'మునుపటి ప్రశ్నలు',
    noHistory: 'మీరు అడిగిన ప్రశ్నలు మరియు డాక్యుమెంట్ జాబితా ఇక్కడ కనిపిస్తాయి.',
    lawyerDirectoryTitle: 'బడ్జెట్‌కు తగిన న్యాయవాదుల సిఫార్సులు',
    lawyerDirectorySubtitle:
      'అడ్మిన్ ధృవీకరించిన న్యాయవాదులు పారదర్శక స్కోర్ (విభాగం, ఫీజు, భాష, అందుబాటు, నగరం) ఆధారంగా ర్యాంక్ చేయబడ్డారు.',
    filterPracticeArea: 'న్యాయ విభాగం',
    filterLanguage: 'భాష',
    filterCity: 'నగరం',
    filterBudget: 'గరిష్ట ఫీజు (₹)',
    matchScoreLabel: 'మ్యాచ్ స్కోర్',
    showBreakdown: 'స్కోర్ వివరాలు',
    hideBreakdown: 'వివరాలు దాచు',
    bookConsultation: 'కన్సల్టేషన్ బుక్ చేయండి',
    noLawyersMatch: 'ఈ ఫిల్టర్లకు తగిన ధృవీకరించబడిన న్యాయవాదులు లేరు.',
    consentCheckboxLabel:
      'సంప్రదింపు సిద్ధం చేయడానికి నా AI కేసు సారాంశాన్ని ఈ న్యాయవాదితో పంచుకోవడానికి అంగీకరిస్తున్నాను.',
    confirmBooking: 'అభ్యర్థన పంపండి',
    bookingsTitle: 'కన్సల్టేషన్ అభ్యర్థనలు & స్థితి',
    noBookings: 'ఇంకా బుకింగ్‌లు లేవు. న్యాయవాదులను వెతకండి ట్యాబ్ నుండి ఎంచుకోండి.',
    acceptReschedule: 'కొత్త సమయాన్ని అంగీకరించండి',
    rejectReschedule: 'తిరస్కరించి మరో న్యాయవాదిని చూడండి',
    cancelBooking: 'రద్దు చేయండి',
    markCompleted: 'పూర్తయినట్లు గుర్తించండి',
  },
};
