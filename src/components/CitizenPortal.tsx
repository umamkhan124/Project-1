import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Clock,
  Mic,
  MicOff,
  Search,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { LANGUAGE_LABELS, PRACTICE_CATEGORIES, TRANSLATIONS } from '../i18n/translations';
import type {
  AvailabilitySlot,
  Booking,
  PracticeCategory,
  QueryRecord,
  RankedLawyerResult,
  SafeUser,
  SupportedLanguage,
} from '../types';

interface CitizenPortalProps {
  user: SafeUser;
  language: SupportedLanguage;
  activeTab: 'guidance' | 'lawyers' | 'bookings';
  onChangeTab: (tab: 'guidance' | 'lawyers' | 'bookings') => void;
}

const SAMPLE_PROMPTS: Record<SupportedLanguage, Array<{ label: string; text: string }>> = {
  en: [
    {
      label: 'Withheld Security Deposit',
      text: 'I vacated my rented flat in Delhi last month after paying all utility bills, but my landlord refuses to return my ₹35,000 security deposit and stopped answering calls.',
    },
    {
      label: 'Unpaid Salary & Termination',
      text: 'My employer terminated me without written notice and has withheld my last two months of salary totaling ₹64,000.',
    },
    {
      label: 'Defective E-Commerce Refund',
      text: 'I received a defective laptop ordered online for ₹45,000 and the platform customer care closed my return ticket without a refund.',
    },
    {
      label: 'Urgent UPI Fraud (1930)',
      text: 'Someone tricked me into approving a fake ₹28,000 UPI request 30 minutes ago and the money was debited from my bank account.',
    },
  ],
  hi: [
    {
      label: 'सिक्योरिटी डिपॉजिट विवाद',
      text: 'मैंने पिछले महीने दिल्ली में किराए का मकान खाली कर दिया, लेकिन मकान मालिक मेरे ₹35,000 सिक्योरिटी डिपॉजिट वापस नहीं कर रहे और मेरा नंबर ब्लॉक कर दिया है।',
    },
    {
      label: 'वेतन बकाया व बर्खास्तगी',
      text: 'मेरी कंपनी ने बिना किसी लिखित नोटिस के मुझे नौकरी से निकाल दिया और पिछले 2 महीने की सैलरी ₹52,000 अभी तक नहीं दी है।',
    },
    {
      label: 'ऑनलाइन सामान रिफंड',
      text: 'मैंने ऑनलाइन ₹18,000 का मोबाइल खरीदा था जो खराब निकला, लेकिन कंपनी रिफंड देने से मना कर रही है।',
    },
    {
      label: 'तत्काल पुलिस/धमकी सहायता',
      text: 'मेरे पड़ोसी मुझे और मेरे परिवार को गंभीर धमकी दे रहे हैं और आज रात घर पर हमला करने की बात कह रहे हैं। मुझे तुरंत क्या करना चाहिए?',
    },
  ],
  mr: [
    {
      label: 'सिक्युरिटी डिपॉझिट थकबाकी',
      text: 'मी गेल्या महिन्यात मुंबईत भाड्याचे घर रिकामे केले आणि सर्व वीज बिले भरली, तरीही घरमालक माझे ₹४०,००० सिक्युरिटी डिपॉझिट परत देत नाहीये.',
    },
    {
      label: 'थकीत पगार व नोकरी समाप्ती',
      text: 'माझ्या कंपनीने कोणतीही लेखी नोटीस न देता मला कामावरून काढले आणि माझा २ महिन्यांचा पगार ₹५५,००० दिला नाही.',
    },
    {
      label: 'ऑनलाइन वस्तू परतावा',
      text: 'मी ऑनलाइन ₹२२,००० चा फोन घेतला जो सदोष निघाला, पण कंपनीने परतावा देण्यास नकार दिला आहे.',
    },
    {
      label: 'तातडीची यूपीआय फसवणूक',
      text: 'अर्धा तासापूर्वी कोणीतरी फसवून माझ्या खात्यातून ₹२५,००० यूपीआयद्वारे काढून घेतले आहेत. मी ताबडतोब काय करावे?',
    },
  ],
  te: [
    {
      label: 'సెక్యూరిటీ డిపాజిట్ వివాదం',
      text: 'నేను గత నెలలో హైదరాబాద్‌లో అద్దె ఇల్లు ఖాళీ చేశాను, అన్ని బిల్లులు చెల్లించాను. అయినప్పటికీ ఇంటి యజమాని నా ₹35,000 సెక్యూరిటీ డిపాజిట్ తిరిగి ఇవ్వడం లేదు.',
    },
    {
      label: 'జీతం బకాయి మరియు తొలగింపు',
      text: 'మా కంపెనీ ఎలాంటి రాతపూర్వక నోటీసు ఇవ్వకుండా నన్ను ఉద్యోగం నుండి తొలగించి, నా 2 నెలల జీతం ₹58,000 నిలిపివేసింది.',
    },
    {
      label: 'ఆన్‌లైన్ వస్తువు రీఫండ్',
      text: 'నేను ఆన్‌లైన్‌లో కొన్న ₹30,000 ల్యాప్‌టాప్ పాడైపోయింది, కానీ కంపెనీ రీఫండ్ ఇవ్వడానికి నిరాకరిస్తోంది.',
    },
    {
      label: 'తక్షణ యూపీఐ మోసం (1930)',
      text: '20 నిమిషాల క్రితం నకిలీ యూపీఐ లింక్ ద్వారా నా బ్యాంక్ ఖాతా నుండి ₹24,000 మోసపూరితంగా డెబిట్ అయ్యాయి. నేను వెంటనే ఏమి చేయాలి?',
    },
  ],
};

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function languageCodeToFilterName(lang: SupportedLanguage): string {
  if (lang === 'hi') return 'Hindi';
  if (lang === 'mr') return 'Marathi';
  if (lang === 'te') return 'Telugu';
  return 'All';
}

export function CitizenPortal({
  user,
  language,
  activeTab,
  onChangeTab,
}: CitizenPortalProps) {
  const t = TRANSLATIONS[language];

  const [questionText, setQuestionText] = useState('');
  const [inputMode, setInputMode] = useState<'text' | 'voice'>('text');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [guidanceError, setGuidanceError] = useState('');
  const [queries, setQueries] = useState<QueryRecord[]>([]);
  const [activeQuery, setActiveQuery] = useState<QueryRecord | null>(null);
  const [clarificationText, setClarificationText] = useState('');
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});

  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaChunksRef = useRef<BlobPart[]>([]);

  const [filterArea, setFilterArea] = useState<PracticeCategory | 'All'>('All');
  const [filterLanguage, setFilterLanguage] = useState<string>(languageCodeToFilterName(language));
  const [filterCity, setFilterCity] = useState<string>(user.city || '');
  const [filterBudget, setFilterBudget] = useState<number>(user.budgetMax || 1500);
  const [rankedLawyers, setRankedLawyers] = useState<RankedLawyerResult[]>([]);
  const [loadingLawyers, setLoadingLawyers] = useState(false);
  const [expandedBreakdown, setExpandedBreakdown] = useState<Record<string, boolean>>({});

  const [bookingTarget, setBookingTarget] = useState<RankedLawyerResult | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(null);
  const [consentGiven, setConsentGiven] = useState(true);
  const [bookingSummary, setBookingSummary] = useState('');
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);

  useEffect(() => {
    loadQueries();
    loadBookings();
  }, [user.id]);

  useEffect(() => {
    if (activeTab === 'lawyers') {
      searchLawyers();
    }
    if (activeTab === 'bookings') {
      loadBookings();
    }
  }, [activeTab, filterArea, filterLanguage, filterCity, filterBudget]);

  useEffect(() => {
    return () => {
      stopAudioPlayback();
    };
  }, []);

  async function loadQueries() {
    try {
      const data = await apiRequest<{ queries: QueryRecord[] }>('/api/queries');
      setQueries(data.queries);
      if (data.queries.length > 0 && !activeQuery) {
        setActiveQuery(data.queries[0]);
      }
    } catch {
      // Initial load error handled cleanly
    }
  }

  async function loadBookings() {
    setLoadingBookings(true);
    try {
      const data = await apiRequest<{ bookings: Booking[] }>('/api/bookings');
      setBookings(data.bookings);
    } catch {
      // Handled silently
    } finally {
      setLoadingBookings(false);
    }
  }

  async function searchLawyers(overrideArea?: PracticeCategory | 'All') {
    setLoadingLawyers(true);
    try {
      const params = new URLSearchParams();
      const area = overrideArea ?? filterArea;
      if (area && area !== 'All') params.set('practiceArea', area);
      if (filterLanguage && filterLanguage !== 'All') params.set('language', filterLanguage);
      if (filterCity.trim()) params.set('city', filterCity.trim());
      if (filterBudget > 0) params.set('budgetMax', String(filterBudget));

      const data = await apiRequest<{ lawyers: RankedLawyerResult[] }>(
        `/api/lawyers?${params.toString()}`
      );
      setRankedLawyers(data.lawyers);
    } catch {
      setRankedLawyers([]);
    } finally {
      setLoadingLawyers(false);
    }
  }

  function stopAudioPlayback() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingAudio(false);
  }

  async function handleToggleRecording() {
    setGuidanceError('');
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setGuidanceError('Microphone capture is not available in this browser context. Please type below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      mediaChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) mediaChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const audioBlob = new Blob(mediaChunksRef.current, { type: mimeType });
        if (audioBlob.size < 400) {
          setGuidanceError('No clear speech detected. Please speak again or type your question.');
          return;
        }
        setIsTranscribing(true);
        try {
          const base64 = await blobToBase64(audioBlob);
          const res = await apiRequest<{ transcript: string }>('/api/voice/transcribe', {
            method: 'POST',
            body: JSON.stringify({
              audioBase64: base64,
              mimeType,
              language,
            }),
          });
          if (res.transcript) {
            setQuestionText((prev) => (prev ? `${prev} ${res.transcript}` : res.transcript));
            setInputMode('voice');
          } else {
            setGuidanceError('Speech could not be recognized. Please retry or type your question.');
          }
        } catch (err) {
          setGuidanceError(err instanceof Error ? err.message : 'Voice transcription failed.');
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setGuidanceError('Microphone permission was denied. Allow microphone access or type below.');
    }
  }

  async function handleSubmitQuestion(isClarification = false) {
    const textToSend = isClarification && activeQuery ? activeQuery.text : questionText.trim();
    if (!textToSend) return;
    if (isClarification && !clarificationText.trim()) return;

    stopAudioPlayback();
    setGuidanceError('');
    setIsAnalyzing(true);
    try {
      const res = await apiRequest<{ query: QueryRecord }>('/api/queries', {
        method: 'POST',
        body: JSON.stringify({
          text: textToSend,
          clarificationAnswers: isClarification ? clarificationText.trim() : undefined,
          inputMode,
          language,
        }),
      });
      setActiveQuery(res.query);
      setQueries((prev) => [res.query, ...prev]);
      if (!isClarification) {
        setQuestionText('');
      }
      setClarificationText('');
    } catch (err) {
      setGuidanceError(err instanceof Error ? err.message : 'Unable to analyze legal query.');
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleListenAloud() {
    if (!activeQuery) return;
    if (isPlayingAudio) {
      stopAudioPlayback();
      return;
    }

    const resp = activeQuery.response;
    const textToSpeak = `${resp.explanation}. ${resp.nextSteps.slice(0, 3).join('. ')}. ${resp.disclaimer}`;

    setIsGeneratingAudio(true);
    try {
      const data = await apiRequest<{ audioBase64: string; mimeType: string }>('/api/voice/tts', {
        method: 'POST',
        body: JSON.stringify({
          text: textToSpeak,
          language: resp.language,
        }),
      });
      const audio = new Audio(`data:${data.mimeType};base64,${data.audioBase64}`);
      audioRef.current = audio;
      audio.onended = () => setIsPlayingAudio(false);
      audio.onerror = () => setIsPlayingAudio(false);
      await audio.play();
      setIsPlayingAudio(true);
    } catch {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        const localeMap: Record<SupportedLanguage, string> = {
          en: 'en-IN',
          hi: 'hi-IN',
          mr: 'mr-IN',
          te: 'te-IN',
        };
        utterance.lang = localeMap[resp.language];
        utterance.onend = () => setIsPlayingAudio(false);
        window.speechSynthesis.speak(utterance);
        setIsPlayingAudio(true);
      }
    } finally {
      setIsGeneratingAudio(false);
    }
  }

  function handleFindRecommendedLawyers() {
    if (!activeQuery) return;
    const cat = activeQuery.response.category;
    setFilterArea(cat);
    const langName = languageCodeToFilterName(language);
    setFilterLanguage(langName === 'All' ? 'English' : langName);
    setBookingSummary(activeQuery.response.caseSummaryForLawyer);
    onChangeTab('lawyers');
    searchLawyers(cat);
  }

  function openBookingModal(item: RankedLawyerResult) {
    setBookingTarget(item);
    setSelectedSlot(item.openSlots[0] ?? null);
    setConsentGiven(true);
    setBookingSummary(
      activeQuery?.response.caseSummaryForLawyer ||
        `Seeking consultation regarding ${filterArea !== 'All' ? filterArea : item.lawyer.practiceAreas[0]}.`
    );
    setBookingNotes('');
    setBookingError('');
  }

  async function handleConfirmBooking() {
    if (!bookingTarget || !selectedSlot) return;
    setBookingSubmitting(true);
    setBookingError('');
    try {
      await apiRequest<{ booking: Booking }>('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          lawyerId: bookingTarget.lawyer.id,
          slotId: selectedSlot.id,
          practiceArea:
            filterArea !== 'All' ? filterArea : bookingTarget.lawyer.practiceAreas[0],
          consentGiven,
          caseSummary: bookingSummary,
          notes: bookingNotes,
        }),
      });
      setBookingTarget(null);
      await loadBookings();
      onChangeTab('bookings');
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Unable to send booking request.');
    } finally {
      setBookingSubmitting(false);
    }
  }

  async function handleBookingTransition(
    bookingId: string,
    action: 'agree_reschedule' | 'reject_reschedule' | 'cancel' | 'complete'
  ) {
    try {
      await apiRequest(`/api/bookings/${bookingId}/transition`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      await loadBookings();
      if (action === 'reject_reschedule') {
        onChangeTab('lawyers');
      }
    } catch (err) {
      setGuidanceError(err instanceof Error ? err.message : 'Unable to update booking.');
    }
  }

  return (
    <div className="space-y-8">
      {/* TAB 1: CITIZEN VOICE & TEXT LEGAL ASSISTANT */}
      {activeTab === 'guidance' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
              <div className="max-w-2xl">
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--nv-ink)] leading-tight">
                  {t.heroTitle}
                </h1>
                <p className="text-sm sm:text-base text-slate-600 mt-2.5 leading-relaxed">
                  {t.heroSubtitle}
                </p>
              </div>

              <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <button
                  type="button"
                  onClick={handleToggleRecording}
                  disabled={isTranscribing || isAnalyzing}
                  className={`flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl font-semibold text-sm transition-colors shrink-0 ${
                    isRecording
                      ? 'bg-red-600 text-white hover:bg-red-700'
                      : 'bg-[var(--nv-header-bg)] text-white hover:opacity-95'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <Square className="w-4 h-4 fill-current" />
                      <span>{t.micRecording}</span>
                      <span className="flex items-center gap-0.5 h-4 ml-1" aria-hidden="true">
                        <span className="w-0.5 h-3 bg-[var(--nv-accent)] rounded voice-bar" />
                        <span className="w-0.5 h-4 bg-emerald-400 rounded voice-bar" style={{ animationDelay: '0.15s' }} />
                        <span className="w-0.5 h-2.5 bg-[var(--nv-accent)] rounded voice-bar" style={{ animationDelay: '0.3s' }} />
                      </span>
                    </>
                  ) : isTranscribing ? (
                    <>
                      <MicOff className="w-4 h-4" />
                      <span>{t.micTranscribing}</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-5 h-5 text-[var(--nv-accent)]" />
                      <span>{t.micStart}</span>
                    </>
                  )}
                </button>

                <div className="text-xs text-slate-500 leading-relaxed">
                  Active Voice Language: <strong className="text-[var(--nv-ink)]">{LANGUAGE_LABELS[language]}</strong> · Supports English, हिंदी, मराठी, తెలుగు
                </div>
              </div>

              <div className="mt-4">
                <textarea
                  rows={4}
                  value={questionText}
                  onChange={(e) => {
                    setQuestionText(e.target.value);
                    setInputMode('text');
                  }}
                  placeholder={t.inputPlaceholder}
                  className="w-full px-4 py-3 text-sm sm:text-base text-[var(--nv-ink)] bg-[#F8FAFC] border border-slate-300 rounded-xl focus:outline-none focus:bg-white focus:border-[var(--nv-primary)] transition-colors"
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500 mr-1">{t.quickExamples}:</span>
                {SAMPLE_PROMPTS[language].map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      setQuestionText(sample.text);
                      setInputMode('text');
                    }}
                    className="px-2.5 py-1 text-xs font-medium text-[var(--nv-ink)] bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>

              {guidanceError && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 font-medium">
                  {guidanceError}
                </div>
              )}

              <div className="mt-5 flex items-center justify-between gap-4 pt-4 border-t border-slate-200">
                <p className="text-xs text-slate-500">
                  Citizen Legal Information Assistant · Always cites verified statutes
                </p>
                <button
                  type="button"
                  disabled={isAnalyzing || !questionText.trim()}
                  onClick={() => handleSubmitQuestion(false)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span>{isAnalyzing ? t.analyzingQuestion : t.submitQuestion}</span>
                </button>
              </div>
            </section>

            {/* Active Guidance Response */}
            {activeQuery && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[var(--nv-primary)]">
                        {activeQuery.response.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {new Date(activeQuery.createdAt).toLocaleDateString()}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {LANGUAGE_LABELS[activeQuery.response.language]} · Confidence:{' '}
                        {activeQuery.response.confidence.toUpperCase()}
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-semibold text-[var(--nv-ink)] mt-1">
                      {t.explanationHeading}
                    </h2>
                  </div>

                  <button
                    type="button"
                    disabled={isGeneratingAudio}
                    onClick={handleListenAloud}
                    className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      isPlayingAudio
                        ? 'bg-[var(--nv-header-bg)] text-white border-[var(--nv-header-bg)]'
                        : 'bg-white text-[var(--nv-ink)] border-slate-300 hover:border-[var(--nv-primary)]'
                    }`}
                  >
                    {isPlayingAudio ? (
                      <>
                        <VolumeX className="w-4 h-4 text-[var(--nv-accent)]" />
                        <span>{t.stopListening}</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4 text-[#15803D]" />
                        <span>{isGeneratingAudio ? t.generatingAudio : t.listenAloud}</span>
                      </>
                    )}
                  </button>
                </div>

                {(activeQuery.response.urgent || activeQuery.response.confidence === 'low') && (
                  <div className="p-4 bg-red-50 border border-red-300 rounded-lg flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                    <div className="space-y-1.5 text-sm">
                      <div className="font-semibold text-red-900">{t.urgentBannerTitle}</div>
                      {activeQuery.response.urgencyReason && (
                        <p className="text-red-800">{activeQuery.response.urgencyReason}</p>
                      )}
                      <p className="text-xs font-medium text-red-900">{t.urgentHelplines}</p>
                    </div>
                  </div>
                )}

                {activeQuery.response.needsClarification &&
                  activeQuery.response.clarifyingQuestions.length > 0 && (
                    <div className="p-5 bg-amber-50/70 border border-amber-300 rounded-lg space-y-3">
                      <div className="font-semibold text-sm text-[var(--nv-ink)]">
                        {t.clarificationTitle}
                      </div>
                      <p className="text-xs text-slate-700">{t.clarificationHint}</p>
                      <ul className="list-disc pl-5 text-sm text-[var(--nv-ink)] space-y-1">
                        {activeQuery.response.clarifyingQuestions.map((q, idx) => (
                          <li key={idx}>{q}</li>
                        ))}
                      </ul>
                      <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                        <input
                          type="text"
                          value={clarificationText}
                          onChange={(e) => setClarificationText(e.target.value)}
                          placeholder="..."
                          className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[var(--nv-primary)]"
                        />
                        <button
                          type="button"
                          disabled={isAnalyzing || !clarificationText.trim()}
                          onClick={() => handleSubmitQuestion(true)}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[var(--nv-primary)] hover:bg-[var(--nv-primary-hover)] rounded-lg whitespace-nowrap shrink-0 disabled:opacity-50"
                        >
                          {t.submitClarification}
                        </button>
                      </div>
                    </div>
                  )}

                <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
                  {activeQuery.response.explanation}
                </p>

                {activeQuery.response.factsExtracted.length > 0 && (
                  <div className="pt-4 border-t border-slate-200">
                    <h3 className="text-xs font-semibold text-slate-500 mb-2">
                      {t.factsHeading}
                    </h3>
                    <ul className="space-y-1.5 text-sm text-slate-700">
                      {activeQuery.response.factsExtracted.map((fact, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-[#15803D] font-mono text-xs mt-0.5 tabular-nums">
                            0{idx + 1}
                          </span>
                          <span>{fact}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-200">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--nv-ink)] mb-3">
                      {t.nextStepsHeading}
                    </h3>
                    <ol className="space-y-2.5 text-sm text-slate-700">
                      {activeQuery.response.nextSteps.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="font-mono text-xs font-semibold text-[var(--nv-ink)] bg-slate-100 px-1.5 py-0.5 rounded tabular-nums shrink-0">
                            {idx + 1}
                          </span>
                          <span className="leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-[var(--nv-ink)] mb-3">
                      {t.checklistHeading}
                    </h3>
                    <div className="space-y-2">
                      {activeQuery.response.documentChecklist.map((doc, idx) => {
                        const key = `${activeQuery.id}_${idx}`;
                        const isChecked = Boolean(checkedDocs[key]);
                        return (
                          <label
                            key={key}
                            className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer select-none"
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() =>
                                setCheckedDocs((prev) => ({ ...prev, [key]: !prev[key] }))
                              }
                              className="mt-1 rounded border-slate-300 accent-[#15803D]"
                            />
                            <span className={isChecked ? 'line-through text-slate-400' : ''}>
                              {doc}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200">
                  <h3 className="text-sm font-semibold text-[var(--nv-ink)] mb-3">
                    {t.citationsHeading}
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 pr-4 font-medium">Act / Statute</th>
                          <th className="py-2 pr-4 font-medium">Section</th>
                          <th className="py-2 pr-4 font-medium">Version Date</th>
                          <th className="py-2 font-medium">Relevance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activeQuery.response.citations.map((cit, i) => (
                          <tr key={`${cit.sourceId}_${i}`}>
                            <td className="py-2.5 pr-4 font-medium text-[var(--nv-ink)]">
                              {cit.actName}
                            </td>
                            <td className="py-2.5 pr-4 text-slate-700">{cit.section}</td>
                            <td className="py-2.5 pr-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                              {cit.versionDate}
                            </td>
                            <td className="py-2.5 text-slate-600">{cit.relevanceNote}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 text-xs text-slate-600 max-w-xl">
                    <div className="font-semibold text-slate-700">{t.uncertaintyHeading}</div>
                    <p>{activeQuery.response.uncertaintyNote}</p>
                    <p className="font-medium text-slate-700">{activeQuery.response.disclaimer}</p>
                  </div>

                  <button
                    type="button"
                    onClick={handleFindRecommendedLawyers}
                    className="px-5 py-2.5 text-sm font-semibold text-[var(--nv-accent-text)] bg-[var(--nv-accent)] hover:bg-[var(--nv-accent-hover)] rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    {t.findLawyersCta}
                  </button>
                </div>
              </section>
            )}
          </div>

          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-sm font-semibold text-[var(--nv-ink)] pb-3 border-b border-slate-200">
              {t.queryHistoryHeading}
            </h2>
            {queries.length === 0 ? (
              <p className="text-xs text-slate-500 mt-4 leading-relaxed">{t.noHistory}</p>
            ) : (
              <div className="divide-y divide-slate-100 mt-2">
                {queries.map((q) => {
                  const isSelected = activeQuery?.id === q.id;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        stopAudioPlayback();
                        setActiveQuery(q);
                      }}
                      className={`w-full text-left py-3 px-2 rounded-lg transition-colors ${
                        isSelected ? 'bg-slate-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="font-semibold text-[var(--nv-primary)]">{q.category}</span>
                        <span className="tabular-nums">
                          {new Date(q.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-[var(--nv-ink)] mt-1 line-clamp-2">
                        {q.text}
                      </p>
                      <div className="text-[11px] text-slate-500 mt-1">
                        {q.inputMode === 'voice' ? 'Voice' : 'Text'} · {LANGUAGE_LABELS[q.language]}
                        {q.urgent ? ' · Urgent Flagged' : ''}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* TAB 2: LAWYER DISCOVERY & WEIGHTED RECOMMENDATION ENGINE */}
      {activeTab === 'lawyers' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h1 className="font-display text-2xl font-semibold text-[var(--nv-ink)]">
              {t.lawyerDirectoryTitle}
            </h1>
            <p className="text-sm text-slate-600 mt-1">{t.lawyerDirectorySubtitle}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5 pt-5 border-t border-slate-200">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.filterPracticeArea}
                </label>
                <select
                  value={filterArea}
                  onChange={(e) => setFilterArea(e.target.value as PracticeCategory | 'All')}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[var(--nv-primary)]"
                >
                  <option value="All">All Practice Areas</option>
                  {PRACTICE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.filterLanguage}
                </label>
                <select
                  value={filterLanguage}
                  onChange={(e) => setFilterLanguage(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[var(--nv-primary)]"
                >
                  <option value="All">Any Language</option>
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Marathi">Marathi</option>
                  <option value="Telugu">Telugu</option>
                  <option value="Kannada">Kannada</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.filterCity}
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={filterCity}
                    onChange={(e) => setFilterCity(e.target.value)}
                    placeholder="Delhi, Mumbai, Hyderabad..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[var(--nv-primary)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.filterBudget}:{' '}
                  <span className="font-mono tabular-nums">
                    ₹{filterBudget.toLocaleString('en-IN')}
                  </span>
                </label>
                <input
                  type="range"
                  min={500}
                  max={5000}
                  step={100}
                  value={filterBudget}
                  onChange={(e) => setFilterBudget(Number(e.target.value))}
                  className="w-full accent-[var(--nv-primary)] mt-2"
                />
              </div>
            </div>
          </section>

          {loadingLawyers ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-white border border-slate-200 rounded-xl p-6 h-36 animate-pulse" />
              ))}
            </div>
          ) : rankedLawyers.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
              {t.noLawyersMatch}
            </div>
          ) : (
            <div className="space-y-4">
              {rankedLawyers.map((item, idx) => {
                const isExpanded = Boolean(expandedBreakdown[item.lawyer.id]);
                const initials = item.lawyer.name
                  .replace('Adv.', '')
                  .trim()
                  .split(' ')
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join('');

                return (
                  <article
                    key={item.lawyer.id}
                    className="bg-white border border-slate-200 rounded-xl p-6"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-lg bg-[var(--nv-header-bg)] text-white font-display font-semibold flex items-center justify-center shrink-0">
                          {initials}
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-semibold text-[var(--nv-ink)] tabular-nums">
                              #{idx + 1}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{item.lawyer.city}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">Bar ID {item.lawyer.barCouncilId}</span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#15803D] font-semibold">Verified Advocate</span>
                          </div>
                          <h2 className="text-lg font-semibold text-[var(--nv-ink)]">
                            {item.lawyer.name}
                          </h2>
                          <p className="text-sm text-slate-600 max-w-2xl">{item.lawyer.bio}</p>
                          <div className="text-xs text-slate-600 pt-1">
                            <span className="font-medium text-slate-800">Areas:</span>{' '}
                            {item.lawyer.practiceAreas.join(', ')}{' '}
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span className="font-medium text-slate-800">Languages:</span>{' '}
                            {item.lawyer.languages.join(', ')}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-200">
                        <div className="text-left lg:text-right">
                          <div className="text-xs text-slate-500">{t.matchScoreLabel}</div>
                          <div className="font-mono text-2xl font-semibold text-[var(--nv-ink)] tabular-nums">
                            {item.totalScore.toFixed(1)}
                            <span className="text-sm text-slate-400 font-normal"> / 100</span>
                          </div>
                          <div className="text-xs font-mono text-slate-700 tabular-nums mt-0.5">
                            ₹{item.lawyer.feeMin.toLocaleString('en-IN')} – ₹
                            {item.lawyer.feeMax.toLocaleString('en-IN')}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedBreakdown((prev) => ({
                                ...prev,
                                [item.lawyer.id]: !prev[item.lawyer.id],
                              }))
                            }
                            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:border-slate-500 whitespace-nowrap"
                          >
                            <span>{isExpanded ? t.hideBreakdown : t.showBreakdown}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={item.openSlots.length === 0}
                            onClick={() => openBookingModal(item)}
                            className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap"
                          >
                            {item.openSlots.length > 0 ? t.bookConsultation : 'No Open Slots'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-5 pt-5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {item.breakdown.map((factor) => {
                          const maxPoints = Number((factor.weight * 100).toFixed(0));
                          const pct =
                            maxPoints > 0
                              ? Math.min(100, Math.round((factor.weightedPoints / maxPoints) * 100))
                              : 0;
                          return (
                            <div key={factor.key} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-[var(--nv-ink)]">
                                  {factor.label} ({maxPoints}%)
                                </span>
                                <span className="font-mono tabular-nums text-slate-700">
                                  {factor.weightedPoints.toFixed(1)} / {maxPoints}
                                </span>
                              </div>
                              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[var(--nv-primary)]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <p className="text-[11px] text-slate-500">{factor.detail}</p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CONSULTATION BOOKINGS */}
      {activeTab === 'bookings' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200">
            <h1 className="font-display text-2xl font-semibold text-[var(--nv-ink)]">
              {t.bookingsTitle}
            </h1>
            <button
              type="button"
              onClick={() => onChangeTab('lawyers')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[var(--nv-primary)] hover:bg-[var(--nv-primary-hover)] rounded-lg whitespace-nowrap"
            >
              {t.citizenTabLawyers}
            </button>
          </div>

          {loadingBookings ? (
            <p className="text-sm text-slate-500">Loading consultations...</p>
          ) : bookings.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-600">{t.noBookings}</div>
          ) : (
            <div className="divide-y divide-slate-200">
              {bookings.map((b) => (
                <div key={b.id} className="py-5 first:pt-0 last:pb-0 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[var(--nv-primary)]">{b.status}</span>
                        <span aria-hidden="true">·</span>
                        <span>{b.practiceArea}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{b.slotLabel}</span>
                      </div>
                      <h2 className="text-base font-semibold text-[var(--nv-ink)] mt-1">
                        {b.lawyerName}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {b.status === 'Rescheduled' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleBookingTransition(b.id, 'agree_reschedule')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
                          >
                            {t.acceptReschedule}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBookingTransition(b.id, 'reject_reschedule')}
                            className="px-3 py-1.5 text-xs font-semibold text-red-700 border border-red-300 hover:bg-red-50 rounded-lg"
                          >
                            {t.rejectReschedule}
                          </button>
                        </>
                      )}

                      {b.status === 'Accepted' && (
                        <button
                          type="button"
                          onClick={() => handleBookingTransition(b.id, 'complete')}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[var(--nv-primary)] hover:bg-[var(--nv-primary-hover)] rounded-lg"
                        >
                          {t.markCompleted}
                        </button>
                      )}

                      {(b.status === 'Pending' || b.status === 'Accepted') && (
                        <button
                          type="button"
                          onClick={() => handleBookingTransition(b.id, 'cancel')}
                          className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-300 hover:border-red-300 hover:text-red-700 rounded-lg"
                        >
                          {t.cancelBooking}
                        </button>
                      )}
                    </div>
                  </div>

                  {b.status === 'Rescheduled' && b.proposedSlotLabel && (
                    <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-xs text-[var(--nv-ink)] flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#B47B08] shrink-0" />
                      <span>
                        Lawyer proposed new slot:{' '}
                        <strong className="font-mono">{b.proposedSlotLabel}</strong>
                      </span>
                    </div>
                  )}

                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-700">
                      {b.consentGiven ? 'Shared Case Summary:' : 'Privacy Setting:'}
                    </span>{' '}
                    {b.caseSummary}
                  </p>

                  {b.notifications.length > 0 && (
                    <div className="text-[11px] text-slate-500">
                      Latest update: {b.notifications[0].message} (
                      {new Date(b.notifications[0].timestamp).toLocaleString()})
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* BOOKING MODAL WITH PRIVACY CONSENT */}
      {bookingTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-200">
              <div>
                <h2 className="font-display text-xl font-semibold text-[var(--nv-ink)]">
                  {t.bookConsultation}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {bookingTarget.lawyer.name} · ₹
                  {bookingTarget.lawyer.feeMin.toLocaleString('en-IN')}–₹
                  {bookingTarget.lawyer.feeMax.toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingTarget(null)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Select Available Slot
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {bookingTarget.openSlots.map((slot) => {
                  const active = selectedSlot?.id === slot.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`p-2.5 text-left text-xs rounded-lg border transition-colors font-mono tabular-nums ${
                        active
                          ? 'border-[#15803D] bg-emerald-50/60 text-[var(--nv-ink)] font-semibold'
                          : 'border-slate-200 text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      <div>{slot.date}</div>
                      <div className="text-slate-500">
                        {slot.startTime}–{slot.endTime} · {slot.mode}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 p-3 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 accent-[#15803D]"
              />
              <span>{t.consentCheckboxLabel}</span>
            </label>

            {consentGiven && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Case Summary Shared with Lawyer
                </label>
                <textarea
                  rows={3}
                  value={bookingSummary}
                  onChange={(e) => setBookingSummary(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[var(--nv-primary)]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Additional Note (optional)
              </label>
              <input
                type="text"
                value={bookingNotes}
                onChange={(e) => setBookingNotes(e.target.value)}
                placeholder="Preferred language or brief note..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[var(--nv-primary)]"
              />
            </div>

            {bookingError && (
              <p className="text-xs text-red-700 font-medium">{bookingError}</p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setBookingTarget(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={bookingSubmitting || !selectedSlot}
                onClick={handleConfirmBooking}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg disabled:opacity-50"
              >
                <CheckSquare className="w-4 h-4" />
                <span>{bookingSubmitting ? 'Sending...' : t.confirmBooking}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
