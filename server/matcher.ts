import type {
  AvailabilitySlot,
  LawyerProfile,
  MatchingWeights,
  PracticeCategory,
  RankedLawyerResult,
  ScoreFactor,
} from './types.ts';

export interface LawyerSearchCriteria {
  practiceArea?: PracticeCategory | 'All';
  language?: string; // 'Hindi' | 'English' | 'All' | etc.
  city?: string;
  budgetMax?: number;
}

/**
 * Implements NyayaVoice's two-step Lawyer Matching Logic (Design Deck Slide 16):
 * Step 1: Hard filters -> Verified lawyers only; matching practice area (if specified); required language offered.
 * Step 2: Weighted score -> Score = 100 * sum(w_i * s_i), with transparent per-factor breakdown.
 */
export function rankLawyers(
  lawyers: LawyerProfile[],
  slots: AvailabilitySlot[],
  weights: MatchingWeights,
  criteria: LawyerSearchCriteria
): RankedLawyerResult[] {
  const targetArea = criteria.practiceArea && criteria.practiceArea !== 'All' ? criteria.practiceArea : undefined;
  const targetLanguage =
    criteria.language && criteria.language !== 'All' ? criteria.language.trim().toLowerCase() : undefined;
  const targetCity = criteria.city ? criteria.city.trim().toLowerCase() : undefined;
  const budget = criteria.budgetMax && criteria.budgetMax > 0 ? criteria.budgetMax : undefined;

  // Step 1: Hard Filters
  const eligible = lawyers.filter((lawyer) => {
    if (!lawyer.verified || lawyer.verificationStatus !== 'Verified') {
      return false;
    }
    if (targetArea && !lawyer.practiceAreas.includes(targetArea)) {
      return false;
    }
    if (
      targetLanguage &&
      !lawyer.languages.some((lang) => lang.toLowerCase() === targetLanguage)
    ) {
      return false;
    }
    return true;
  });

  // Step 2: Weighted Score Calculation
  const results: RankedLawyerResult[] = eligible.map((lawyer) => {
    const openSlots = slots
      .filter((s) => s.lawyerId === lawyer.id && !s.isBooked)
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));

    // 1. Practice Area fit (35%)
    let areaScore = 0.7;
    let areaDetail = `${lawyer.practiceAreas.length} verified areas`;
    if (targetArea) {
      const idx = lawyer.practiceAreas.indexOf(targetArea);
      areaScore = idx === 0 ? 1.0 : 0.88;
      areaDetail = idx === 0 ? `Primary focus: ${targetArea}` : `Listed practice area: ${targetArea}`;
    }

    // 2. Fee fit (25%): 1.0 within budget, falling linearly to 0.0 at twice the budget
    let feeScore = 0.8;
    let feeDetail = `₹${lawyer.feeMin.toLocaleString('en-IN')}–₹${lawyer.feeMax.toLocaleString('en-IN')}`;
    if (budget !== undefined) {
      if (lawyer.feeMin <= budget) {
        feeScore = 1.0;
        feeDetail = `Within ₹${budget.toLocaleString('en-IN')} budget (starts at ₹${lawyer.feeMin.toLocaleString('en-IN')})`;
      } else if (lawyer.feeMin >= 2 * budget) {
        feeScore = 0.0;
        feeDetail = `Exceeds 2x budget (starts at ₹${lawyer.feeMin.toLocaleString('en-IN')})`;
      } else {
        feeScore = Math.max(0, Math.min(1, 1 - (lawyer.feeMin - budget) / budget));
        feeDetail = `Slightly above ₹${budget.toLocaleString('en-IN')} budget (starts at ₹${lawyer.feeMin.toLocaleString('en-IN')})`;
      }
    }

    // 3. Language fit (15%)
    let langScore = 0.85;
    let langDetail = lawyer.languages.join(', ');
    if (targetLanguage) {
      const exactPrimary = lawyer.languages[0]?.toLowerCase() === targetLanguage;
      langScore = exactPrimary ? 1.0 : 0.9;
      langDetail = `Fluent in ${criteria.language} (${lawyer.languages.join(', ')})`;
    }

    // 4. Availability fit (10%)
    const slotCount = openSlots.length;
    const availScore = slotCount >= 3 ? 1.0 : slotCount === 2 ? 0.85 : slotCount === 1 ? 0.65 : 0.0;
    const availDetail = slotCount > 0 ? `${slotCount} open consultation slot${slotCount > 1 ? 's' : ''}` : 'No open slots currently';

    // 5. Location fit (10%)
    let locScore = 0.6;
    let locDetail = `${lawyer.city} (Remote/Phone available)`;
    if (targetCity) {
      if (lawyer.city.toLowerCase() === targetCity) {
        locScore = 1.0;
        locDetail = `Same city: ${lawyer.city}`;
      } else {
        const hasRemote = openSlots.some((s) => s.mode === 'Phone' || s.mode === 'Video');
        locScore = hasRemote ? 0.55 : 0.25;
        locDetail = hasRemote ? `${lawyer.city} (Phone/Video slots available)` : `${lawyer.city} (Different city)`;
      }
    }

    // 6. Rating & Experience fit (5%)
    const ratingNorm = Math.min(1, Math.max(0, (lawyer.rating - 3.0) / 2.0));
    const expNorm = Math.min(1, lawyer.experienceYears / 15);
    const reScore = 0.6 * ratingNorm + 0.4 * expNorm;
    const reDetail = `${lawyer.rating.toFixed(1)}★ · ${lawyer.experienceYears} yrs experience`;

    const breakdown: ScoreFactor[] = [
      {
        key: 'practiceArea',
        label: 'Practice Area',
        weight: weights.practiceArea,
        rawScore: Number(areaScore.toFixed(2)),
        weightedPoints: Number((100 * weights.practiceArea * areaScore).toFixed(1)),
        detail: areaDetail,
      },
      {
        key: 'feeFit',
        label: 'Fee Fit',
        weight: weights.feeFit,
        rawScore: Number(feeScore.toFixed(2)),
        weightedPoints: Number((100 * weights.feeFit * feeScore).toFixed(1)),
        detail: feeDetail,
      },
      {
        key: 'language',
        label: 'Language',
        weight: weights.language,
        rawScore: Number(langScore.toFixed(2)),
        weightedPoints: Number((100 * weights.language * langScore).toFixed(1)),
        detail: langDetail,
      },
      {
        key: 'availability',
        label: 'Availability',
        weight: weights.availability,
        rawScore: Number(availScore.toFixed(2)),
        weightedPoints: Number((100 * weights.availability * availScore).toFixed(1)),
        detail: availDetail,
      },
      {
        key: 'location',
        label: 'Location',
        weight: weights.location,
        rawScore: Number(locScore.toFixed(2)),
        weightedPoints: Number((100 * weights.location * locScore).toFixed(1)),
        detail: locDetail,
      },
      {
        key: 'ratingExperience',
        label: 'Rating & Experience',
        weight: weights.ratingExperience,
        rawScore: Number(reScore.toFixed(2)),
        weightedPoints: Number((100 * weights.ratingExperience * reScore).toFixed(1)),
        detail: reDetail,
      },
    ];

    const totalScore = Number(
      breakdown.reduce((acc, factor) => acc + factor.weightedPoints, 0).toFixed(1)
    );

    return {
      lawyer,
      openSlots,
      totalScore,
      breakdown,
    };
  });

  results.sort((a, b) => b.totalScore - a.totalScore);
  return results;
}
