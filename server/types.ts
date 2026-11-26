export type UserRole = 'citizen' | 'lawyer' | 'admin';
export type AdminLevel = 'super_admin' | 'verification_admin' | 'kb_admin';
export type SupportedLanguage = 'en' | 'hi' | 'mr' | 'te';

export type PracticeCategory =
  | 'Tenancy & Rent'
  | 'Consumer Disputes'
  | 'Employment & Wages'
  | 'Family & Domestic'
  | 'Cyber Fraud & IT'
  | 'Criminal & Urgent Rights'
  | 'Civil & Property';

export type BookingStatus =
  | 'Pending'
  | 'Rescheduled'
  | 'Accepted'
  | 'Declined'
  | 'Completed'
  | 'Cancelled';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  adminLevel?: AdminLevel;
  adminTitle?: string;
  preferredLanguage: SupportedLanguage;
  city: string;
  budgetMax?: number;
  createdAt: string;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  adminLevel?: AdminLevel;
  adminTitle?: string;
  preferredLanguage: SupportedLanguage;
  city: string;
  budgetMax?: number;
  createdAt: string;
}

export interface LawyerProfile {
  id: string;
  userId: string;
  name: string;
  email: string;
  barCouncilId: string;
  practiceAreas: PracticeCategory[];
  languages: string[];
  city: string;
  feeMin: number;
  feeMax: number;
  experienceYears: number;
  rating: number;
  bio: string;
  verified: boolean;
  verificationStatus: 'Pending' | 'Verified' | 'Suspended';
  verifiedAt?: string;
}

export interface AvailabilitySlot {
  id: string;
  lawyerId: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: 'Phone' | 'In-Person' | 'Video';
  isBooked: boolean;
}

export interface LegalSource {
  id: string;
  category: PracticeCategory;
  actName: string;
  section: string;
  title: string;
  summaryEn: string;
  summaryHi: string;
  summaryMr?: string;
  summaryTe?: string;
  keywords: string[];
  versionNumber: number;
  versionDate: string;
  updatedBy: string;
  sourceFileName?: string;
}

export interface CitationItem {
  sourceId: string;
  actName: string;
  section: string;
  versionDate: string;
  relevanceNote: string;
}

export interface GuidanceResponse {
  id: string;
  queryId: string;
  needsClarification: boolean;
  clarifyingQuestions: string[];
  category: PracticeCategory;
  factsExtracted: string[];
  urgent: boolean;
  urgencyReason?: string;
  confidence: 'high' | 'medium' | 'low';
  explanation: string;
  nextSteps: string[];
  documentChecklist: string[];
  citations: CitationItem[];
  uncertaintyNote: string;
  disclaimer: string;
  caseSummaryForLawyer: string;
  language: SupportedLanguage;
  createdAt: string;
}

export interface QueryRecord {
  id: string;
  userId: string;
  text: string;
  clarificationAnswers?: string;
  inputMode: 'text' | 'voice';
  language: SupportedLanguage;
  category: PracticeCategory;
  urgent: boolean;
  createdAt: string;
  response: GuidanceResponse;
}

export interface BookingNotification {
  id: string;
  message: string;
  timestamp: string;
  actor: UserRole;
}

export interface Booking {
  id: string;
  citizenId: string;
  citizenName: string;
  lawyerId: string;
  lawyerName: string;
  slotId: string;
  slotLabel: string;
  proposedSlotId?: string;
  proposedSlotLabel?: string;
  practiceArea: PracticeCategory;
  status: BookingStatus;
  consentGiven: boolean;
  caseSummary: string;
  notes?: string;
  lawyerPrepNotes?: string;
  createdAt: string;
  updatedAt: string;
  notifications: BookingNotification[];
}

export interface MatchingWeights {
  practiceArea: number;
  feeFit: number;
  language: number;
  availability: number;
  location: number;
  ratingExperience: number;
}

export interface ScoreFactor {
  key: keyof MatchingWeights;
  label: string;
  weight: number;
  rawScore: number;
  weightedPoints: number;
  detail: string;
}

export interface RankedLawyerResult {
  lawyer: LawyerProfile;
  openSlots: AvailabilitySlot[];
  totalScore: number;
  breakdown: ScoreFactor[];
}

export interface DatabaseState {
  users: User[];
  lawyers: LawyerProfile[];
  slots: AvailabilitySlot[];
  legalSources: LegalSource[];
  queries: QueryRecord[];
  bookings: Booking[];
  weights: MatchingWeights;
}
