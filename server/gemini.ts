import { GoogleGenAI, Type } from '@google/genai';
import type {
  CitationItem,
  GuidanceResponse,
  LegalSource,
  PracticeCategory,
  SupportedLanguage,
} from './types.ts';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const VALID_CATEGORIES: PracticeCategory[] = [
  'Tenancy & Rent',
  'Consumer Disputes',
  'Employment & Wages',
  'Family & Domestic',
  'Cyber Fraud & IT',
  'Criminal & Urgent Rights',
  'Civil & Property',
];

const LANGUAGE_DESCRIPTORS: Record<SupportedLanguage, string> = {
  en: 'English (simple, jargon-free everyday language)',
  hi: 'Hindi (Devanagari script, simple everyday language)',
  mr: 'Marathi (Devanagari script, simple everyday language)',
  te: 'Telugu (Telugu script, simple everyday language)',
};

export function retrieveLegalSources(
  queryText: string,
  allSources: LegalSource[],
  limit = 4
): LegalSource[] {
  const normalized = queryText.toLowerCase();
  const tokens = normalized.split(/[\s,.;:!?()]+/).filter((t) => t.length > 1);

  const scored = allSources.map((src) => {
    let score = 0;
    const haystack = `${src.category} ${src.actName} ${src.title} ${src.summaryEn} ${src.summaryHi} ${src.summaryMr ?? ''} ${src.summaryTe ?? ''}`.toLowerCase();

    for (const kw of src.keywords) {
      if (normalized.includes(kw.toLowerCase())) {
        score += 5;
      }
    }
    for (const token of tokens) {
      if (haystack.includes(token)) {
        score += 1;
      }
    }
    return { src, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored.filter((item) => item.score > 0).slice(0, limit).map((item) => item.src);
  if (top.length > 0) return top;
  return allSources.slice(0, Math.min(3, allSources.length));
}

export interface AnalyzeLegalQueryParams {
  queryId: string;
  userText: string;
  clarificationAnswers?: string;
  language: SupportedLanguage;
  sources: LegalSource[];
}

export async function analyzeAndGuideLegalQuery(
  params: AnalyzeLegalQueryParams
): Promise<GuidanceResponse> {
  const ai = getAiClient();
  const combinedText = params.clarificationAnswers
    ? `${params.userText}\n\nAdditional user clarifications:\n${params.clarificationAnswers}`
    : params.userText;

  const retrieved = retrieveLegalSources(combinedText, params.sources, 5);
  const kbContext = retrieved
    .map(
      (s) =>
        `[SOURCE_ID: ${s.id}] Category: ${s.category} | Act: ${s.actName} | Section: ${s.section} | VersionDate: ${s.versionDate}\nTitle: ${s.title}\nEnglish Summary: ${s.summaryEn}\nHindi Summary: ${s.summaryHi}${s.summaryMr ? `\nMarathi Summary: ${s.summaryMr}` : ''}${s.summaryTe ? `\nTelugu Summary: ${s.summaryTe}` : ''}`
    )
    .join('\n\n');

  const targetLangLabel = LANGUAGE_DESCRIPTORS[params.language];

  const systemInstruction = `You are NyayaVoice, an AI-powered multilingual Indian legal information assistant built specifically for citizens.
CRITICAL RULES:
1. You provide legal INFORMATION and next-step checklists, NEVER formal legal advice, outcome guarantees, or guilt determinations.
2. Output ALL citizen-facing prose fields (clarifyingQuestions, factsExtracted, urgencyReason, explanation, nextSteps, documentChecklist, uncertaintyNote, disclaimer, relevanceNote) strictly in ${targetLangLabel}.
3. Keep caseSummaryForLawyer in concise, neutral English (2-3 sentences) so a lawyer can quickly review it if the user consents.
4. Ground your explanation and citations strictly in the PROVIDED LEGAL KNOWLEDGE BASE PASSAGES below. Cite only sourceIds that appear in the provided passages, preserving exact actName, section, and versionDate.
5. Check if key facts are missing ONLY on the initial query (when no clarificationAnswers are given) AND the user's message is very vague (fewer than 8 meaningful words or missing core dispute context like who/what happened). If facts are sufficient to identify the legal area and give helpful guidance, set needsClarification = false so the user gets immediate value.
6. Set urgent = true if the user mentions immediate arrest, police detention, physical/domestic violence, forcible lockout/eviction happening right now, life/safety threats, or active ongoing financial cyber theft.
7. Always populate uncertaintyNote explaining what depends on state rules, written contracts, or factual verification by a qualified advocate.`;

  const prompt = `USER PROBLEM DESCRIPTION:
"${combinedText}"

HAS USER ALREADY PROVIDED CLARIFICATIONS: ${params.clarificationAnswers ? 'YES (do NOT ask more clarifying questions; set needsClarification=false)' : 'NO'}

RETRIEVED LEGAL KNOWLEDGE BASE PASSAGES:
${kbContext}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          needsClarification: { type: Type.BOOLEAN },
          clarifyingQuestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          category: {
            type: Type.STRING,
            description: `Must be one of: ${VALID_CATEGORIES.join(', ')}`,
          },
          factsExtracted: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          urgent: { type: Type.BOOLEAN },
          urgencyReason: { type: Type.STRING },
          confidence: {
            type: Type.STRING,
            description: 'One of: high, medium, low',
          },
          explanation: { type: Type.STRING },
          nextSteps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          documentChecklist: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          citations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                sourceId: { type: Type.STRING },
                relevanceNote: { type: Type.STRING },
              },
              required: ['sourceId', 'relevanceNote'],
            },
          },
          uncertaintyNote: { type: Type.STRING },
          disclaimer: { type: Type.STRING },
          caseSummaryForLawyer: { type: Type.STRING },
        },
        required: [
          'needsClarification',
          'clarifyingQuestions',
          'category',
          'factsExtracted',
          'urgent',
          'confidence',
          'explanation',
          'nextSteps',
          'documentChecklist',
          'citations',
          'uncertaintyNote',
          'disclaimer',
          'caseSummaryForLawyer',
        ],
      },
    },
  });

  const rawJson = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawJson) as {
    needsClarification: boolean;
    clarifyingQuestions: string[];
    category: string;
    factsExtracted: string[];
    urgent: boolean;
    urgencyReason?: string;
    confidence: 'high' | 'medium' | 'low';
    explanation: string;
    nextSteps: string[];
    documentChecklist: string[];
    citations: Array<{ sourceId: string; relevanceNote: string }>;
    uncertaintyNote: string;
    disclaimer: string;
    caseSummaryForLawyer: string;
  };

  const resolvedCategory: PracticeCategory = VALID_CATEGORIES.includes(
    parsed.category as PracticeCategory
  )
    ? (parsed.category as PracticeCategory)
    : retrieved[0]?.category ?? 'Civil & Property';

  const sourceMap = new Map(params.sources.map((s) => [s.id, s]));
  const verifiedCitations: CitationItem[] = (parsed.citations || [])
    .map((c) => {
      const matched = sourceMap.get(c.sourceId);
      if (!matched) return null;
      return {
        sourceId: matched.id,
        actName: matched.actName,
        section: matched.section,
        versionDate: matched.versionDate,
        relevanceNote: c.relevanceNote,
      };
    })
    .filter((c): c is CitationItem => c !== null);

  if (verifiedCitations.length === 0 && retrieved.length > 0) {
    const fallbackSrc = retrieved[0];
    verifiedCitations.push({
      sourceId: fallbackSrc.id,
      actName: fallbackSrc.actName,
      section: fallbackSrc.section,
      versionDate: fallbackSrc.versionDate,
      relevanceNote: fallbackSrc.title,
    });
  }

  return {
    id: `resp_${Date.now()}`,
    queryId: params.queryId,
    needsClarification: Boolean(parsed.needsClarification) && !params.clarificationAnswers,
    clarifyingQuestions: parsed.clarifyingQuestions ?? [],
    category: resolvedCategory,
    factsExtracted: parsed.factsExtracted ?? [],
    urgent: Boolean(parsed.urgent),
    urgencyReason: parsed.urgencyReason,
    confidence:
      parsed.confidence === 'high' || parsed.confidence === 'medium' || parsed.confidence === 'low'
        ? parsed.confidence
        : 'medium',
    explanation: parsed.explanation,
    nextSteps: parsed.nextSteps ?? [],
    documentChecklist: parsed.documentChecklist ?? [],
    citations: verifiedCitations,
    uncertaintyNote: parsed.uncertaintyNote,
    disclaimer: parsed.disclaimer,
    caseSummaryForLawyer: parsed.caseSummaryForLawyer,
    language: params.language,
    createdAt: new Date().toISOString(),
  };
}

export async function transcribeVoiceAudio(
  base64Audio: string,
  mimeType: string,
  language: SupportedLanguage
): Promise<string> {
  const ai = getAiClient();
  const langName =
    language === 'hi'
      ? 'Hindi'
      : language === 'mr'
      ? 'Marathi'
      : language === 'te'
      ? 'Telugu'
      : 'English';

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-transcribe',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: mimeType || 'audio/webm',
            data: base64Audio,
          },
        },
        {
          text: `Transcribe this spoken audio accurately. The speaker is likely speaking ${langName}, Hindi, Marathi, Telugu, or English regarding an Indian legal question. Return only the clean transcription text without commentary.`,
        },
      ],
    },
  });

  return (response.text ?? '').trim();
}

export async function synthesizeGuidanceSpeech(
  textToRead: string,
  language: SupportedLanguage
): Promise<string> {
  const ai = getAiClient();
  const styleMap: Record<SupportedLanguage, string> = {
    en: 'Warm, calm, clear professional Indian English voice explaining legal rights simply to a citizen',
    hi: 'Warm, calm, clear Indian Hindi voice explaining legal rights simply to a citizen',
    mr: 'Warm, calm, clear Indian Marathi voice explaining legal rights simply to a citizen',
    te: 'Warm, calm, clear Indian Telugu voice explaining legal rights simply to a citizen',
  };

  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash-lite-tts',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: textToRead.slice(0, 1800),
            speechMetadata: {
              style: styleMap[language],
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    throw new Error('TTS model did not return audio data.');
  }
  return base64Audio;
}

export interface ExtractedSourceDraft {
  category: PracticeCategory;
  actName: string;
  section: string;
  title: string;
  summaryEn: string;
  summaryHi: string;
  summaryMr: string;
  summaryTe: string;
  keywords: string[];
}

export async function extractLegalSourcesFromFile(params: {
  fileName: string;
  mimeType: string;
  base64Data?: string;
  textContent?: string;
}): Promise<ExtractedSourceDraft[]> {
  const ai = getAiClient();

  const instruction = `You are a legal knowledge base ingestion assistant for NyayaVoice (India).
Extract 1 to 5 clean, distinct statutory legal source entries from the uploaded document.
For each entry provide:
- category: MUST be one of ${VALID_CATEGORIES.join(', ')}
- actName: exact statute or rule name
- section: relevant section/rule/article
- title: concise descriptive title
- summaryEn: clear 2-3 sentence summary in English
- summaryHi: accurate 2-3 sentence summary in Hindi (Devanagari)
- summaryMr: accurate 2-3 sentence summary in Marathi (Devanagari)
- summaryTe: accurate 2-3 sentence summary in Telugu (Telugu script)
- keywords: 5 to 10 retrieval keywords across English and Indian terms`;

  const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
  if (params.base64Data && params.mimeType === 'application/pdf') {
    parts.push({
      inlineData: {
        mimeType: 'application/pdf',
        data: params.base64Data,
      },
    });
    parts.push({
      text: `Extract structured legal knowledge base entries from this uploaded PDF (${params.fileName}).`,
    });
  } else {
    parts.push({
      text: `Extract structured legal knowledge base entries from the uploaded document (${params.fileName}):\n\n${(params.textContent || '').slice(0, 24000)}`,
    });
  }

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      systemInstruction: instruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING },
            actName: { type: Type.STRING },
            section: { type: Type.STRING },
            title: { type: Type.STRING },
            summaryEn: { type: Type.STRING },
            summaryHi: { type: Type.STRING },
            summaryMr: { type: Type.STRING },
            summaryTe: { type: Type.STRING },
            keywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            'category',
            'actName',
            'section',
            'title',
            'summaryEn',
            'summaryHi',
            'summaryMr',
            'summaryTe',
            'keywords',
          ],
        },
      },
    },
  });

  const raw = (response.text ?? '[]').trim();
  const parsed = JSON.parse(raw) as ExtractedSourceDraft[];
  return (parsed || []).map((item) => ({
    ...item,
    category: VALID_CATEGORIES.includes(item.category as PracticeCategory)
      ? item.category
      : 'Civil & Property',
  }));
}
