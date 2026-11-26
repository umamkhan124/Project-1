import 'dotenv/config';
import express from 'express';
import path from 'path';
import {
  hashPassword,
  requireAdminLevel,
  requireAuth,
  requireRole,
  signToken,
  toSafeUser,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  analyzeAndGuideLegalQuery,
  extractLegalSourcesFromFile,
  synthesizeGuidanceSpeech,
  transcribeVoiceAudio,
} from './server/gemini.ts';
import { rankLawyers } from './server/matcher.ts';
import { getDb, saveDb } from './server/store.ts';
import type {
  AvailabilitySlot,
  Booking,
  LawyerProfile,
  LegalSource,
  MatchingWeights,
  PracticeCategory,
  QueryRecord,
  SupportedLanguage,
  User,
} from './server/types.ts';

function normalizeLanguage(lang: unknown): SupportedLanguage {
  if (lang === 'hi' || lang === 'mr' || lang === 'te') return lang;
  return 'en';
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '20mb' }));

  // =========================================================================
  // AUTH & ACCOUNTS
  // =========================================================================
  app.post('/api/auth/register', (req, res) => {
    try {
      const {
        name,
        email,
        password,
        role,
        preferredLanguage,
        city,
        budgetMax,
        barCouncilId,
        practiceAreas,
        languages,
        feeMin,
        feeMax,
        experienceYears,
        bio,
      } = req.body;

      if (!name || !email || !password) {
        res.status(400).json({ error: 'Name, email, and password are required.' });
        return;
      }

      const cleanRole = role === 'lawyer' ? 'lawyer' : 'citizen';
      const db = getDb();
      const normalizedEmail = String(email).trim().toLowerCase();

      if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const newUser: User = {
        id: `usr_${Date.now()}`,
        name: String(name).trim(),
        email: normalizedEmail,
        passwordHash: hashPassword(String(password)),
        role: cleanRole,
        preferredLanguage: normalizeLanguage(preferredLanguage),
        city: String(city || 'Delhi').trim(),
        budgetMax: cleanRole === 'citizen' ? Number(budgetMax) || 1500 : undefined,
        createdAt: new Date().toISOString(),
      };

      db.users.push(newUser);

      if (cleanRole === 'lawyer') {
        const newLawyer: LawyerProfile = {
          id: `law_${Date.now()}`,
          userId: newUser.id,
          name: newUser.name,
          email: newUser.email,
          barCouncilId: String(
            barCouncilId || `IND/${Math.floor(1000 + Math.random() * 9000)}/2026`
          ).trim(),
          practiceAreas:
            Array.isArray(practiceAreas) && practiceAreas.length > 0
              ? practiceAreas
              : ['Tenancy & Rent', 'Consumer Disputes'],
          languages:
            Array.isArray(languages) && languages.length > 0 ? languages : ['Hindi', 'English'],
          city: newUser.city,
          feeMin: Number(feeMin) || 700,
          feeMax: Number(feeMax) || 1500,
          experienceYears: Number(experienceYears) || 3,
          rating: 4.5,
          bio: String(
            bio || 'Registered legal professional awaiting NyayaVoice verification.'
          ).trim(),
          verified: false,
          verificationStatus: 'Pending',
        };
        db.lawyers.push(newLawyer);
      }

      saveDb(db);
      const token = signToken(newUser);
      res.status(201).json({
        token,
        user: toSafeUser(newUser),
      });
    } catch (err) {
      console.error('Register error:', err);
      res.status(500).json({ error: 'Failed to create account.' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = getDb();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === String(email).trim().toLowerCase()
    );
    if (!user || !verifyPassword(String(password), user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken(user);
    res.json({
      token,
      user: toSafeUser(user),
    });
  });

  app.post('/api/auth/demo-login', (req, res) => {
    const { email } = req.body;
    const db = getDb();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === String(email).trim().toLowerCase()
    );
    if (!user) {
      res.status(404).json({ error: 'Demo account not found.' });
      return;
    }
    const token = signToken(user);
    res.json({
      token,
      user: toSafeUser(user),
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth?.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const lawyerProfile =
      user.role === 'lawyer' ? db.lawyers.find((l) => l.userId === user.id) ?? null : null;
    res.json({
      user: toSafeUser(user),
      lawyerProfile,
    });
  });

  app.patch('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth?.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const { name, preferredLanguage, city, budgetMax } = req.body;
    if (name) user.name = String(name).trim();
    if (preferredLanguage) {
      user.preferredLanguage = normalizeLanguage(preferredLanguage);
    }
    if (city) user.city = String(city).trim();
    if (budgetMax !== undefined) user.budgetMax = Number(budgetMax) || user.budgetMax;

    saveDb(db);
    res.json({ user: toSafeUser(user) });
  });

  // =========================================================================
  // CITIZEN-ONLY VOICE & MULTILINGUAL LEGAL ASSISTANT
  // =========================================================================
  app.post(
    '/api/voice/transcribe',
    requireAuth,
    requireRole('citizen'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const { audioBase64, mimeType, language } = req.body;
        if (!audioBase64) {
          res.status(400).json({ error: 'Audio payload is required.' });
          return;
        }
        const lang = normalizeLanguage(language);
        const transcript = await transcribeVoiceAudio(
          String(audioBase64),
          String(mimeType || 'audio/webm'),
          lang
        );
        res.json({ transcript });
      } catch (err) {
        console.error('Transcription error:', err);
        const message = err instanceof Error ? err.message : 'Failed to transcribe audio.';
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    '/api/voice/tts',
    requireAuth,
    requireRole('citizen'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const { text, language } = req.body;
        if (!text) {
          res.status(400).json({ error: 'Text is required for speech synthesis.' });
          return;
        }
        const lang = normalizeLanguage(language);
        const audioBase64 = await synthesizeGuidanceSpeech(String(text), lang);
        res.json({ audioBase64, mimeType: 'audio/wav' });
      } catch (err) {
        console.error('TTS error:', err);
        const message = err instanceof Error ? err.message : 'Failed to generate speech.';
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    '/api/queries',
    requireAuth,
    requireRole('citizen'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const { text, clarificationAnswers, inputMode, language } = req.body;
        if (!text || String(text).trim().length < 3) {
          res.status(400).json({ error: 'Please describe your legal question.' });
          return;
        }

        const db = getDb();
        const lang = normalizeLanguage(language);
        const queryId = `qry_${Date.now()}`;

        const guidance = await analyzeAndGuideLegalQuery({
          queryId,
          userText: String(text).trim(),
          clarificationAnswers: clarificationAnswers
            ? String(clarificationAnswers).trim()
            : undefined,
          language: lang,
          sources: db.legalSources,
        });

        const record: QueryRecord = {
          id: queryId,
          userId: req.auth!.userId,
          text: String(text).trim(),
          clarificationAnswers: clarificationAnswers
            ? String(clarificationAnswers).trim()
            : undefined,
          inputMode: inputMode === 'voice' ? 'voice' : 'text',
          language: lang,
          category: guidance.category,
          urgent: guidance.urgent,
          createdAt: new Date().toISOString(),
          response: guidance,
        };

        db.queries.unshift(record);
        saveDb(db);

        res.status(201).json({ query: record });
      } catch (err) {
        console.error('Query guidance error:', err);
        const message = err instanceof Error ? err.message : 'Failed to generate legal guidance.';
        res.status(500).json({ error: message });
      }
    }
  );

  app.get('/api/queries', requireAuth, requireRole('citizen'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userQueries = db.queries.filter((q) => q.userId === req.auth!.userId);
    res.json({ queries: userQueries });
  });

  // =========================================================================
  // LAWYER DISCOVERY & WEIGHTED RANKING
  // =========================================================================
  app.get('/api/lawyers', requireAuth, (req, res) => {
    const db = getDb();
    const practiceArea = req.query.practiceArea as PracticeCategory | 'All' | undefined;
    const language = req.query.language as string | undefined;
    const city = req.query.city as string | undefined;
    const budgetMax = req.query.budgetMax ? Number(req.query.budgetMax) : undefined;

    const ranked = rankLawyers(db.lawyers, db.slots, db.weights, {
      practiceArea,
      language,
      city,
      budgetMax,
    });

    res.json({
      lawyers: ranked,
      weights: db.weights,
    });
  });

  // =========================================================================
  // LAWYER PORTAL (Profile, Slots & Case Preparation Notes)
  // =========================================================================
  app.get('/api/lawyer/me', requireAuth, requireRole('lawyer'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const profile = db.lawyers.find((l) => l.userId === req.auth!.userId);
    if (!profile) {
      res.status(404).json({ error: 'Lawyer profile not found.' });
      return;
    }
    const slots = db.slots
      .filter((s) => s.lawyerId === profile.id)
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
    res.json({ profile, slots });
  });

  app.patch(
    '/api/lawyer/me',
    requireAuth,
    requireRole('lawyer'),
    (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const profile = db.lawyers.find((l) => l.userId === req.auth!.userId);
      if (!profile) {
        res.status(404).json({ error: 'Lawyer profile not found.' });
        return;
      }

      const {
        practiceAreas,
        languages,
        city,
        feeMin,
        feeMax,
        experienceYears,
        bio,
        barCouncilId,
      } = req.body;
      if (Array.isArray(practiceAreas) && practiceAreas.length > 0) {
        profile.practiceAreas = practiceAreas;
      }
      if (Array.isArray(languages) && languages.length > 0) {
        profile.languages = languages;
      }
      if (city) profile.city = String(city).trim();
      if (feeMin !== undefined) profile.feeMin = Math.max(0, Number(feeMin));
      if (feeMax !== undefined) profile.feeMax = Math.max(profile.feeMin, Number(feeMax));
      if (experienceYears !== undefined) {
        profile.experienceYears = Math.max(0, Number(experienceYears));
      }
      if (bio !== undefined) profile.bio = String(bio).trim();
      if (barCouncilId) profile.barCouncilId = String(barCouncilId).trim();

      saveDb(db);
      res.json({ profile });
    }
  );

  app.post(
    '/api/lawyer/slots',
    requireAuth,
    requireRole('lawyer'),
    (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const profile = db.lawyers.find((l) => l.userId === req.auth!.userId);
      if (!profile) {
        res.status(404).json({ error: 'Lawyer profile not found.' });
        return;
      }
      const { date, startTime, endTime, mode } = req.body;
      if (!date || !startTime || !endTime) {
        res.status(400).json({ error: 'Date, start time, and end time are required.' });
        return;
      }

      const slot: AvailabilitySlot = {
        id: `slot_${Date.now()}`,
        lawyerId: profile.id,
        date: String(date),
        startTime: String(startTime),
        endTime: String(endTime),
        mode: mode === 'In-Person' || mode === 'Video' ? mode : 'Phone',
        isBooked: false,
      };

      db.slots.push(slot);
      saveDb(db);
      res.status(201).json({ slot });
    }
  );

  app.delete(
    '/api/lawyer/slots/:slotId',
    requireAuth,
    requireRole('lawyer'),
    (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const profile = db.lawyers.find((l) => l.userId === req.auth!.userId);
      if (!profile) {
        res.status(404).json({ error: 'Lawyer profile not found.' });
        return;
      }
      const idx = db.slots.findIndex(
        (s) => s.id === req.params.slotId && s.lawyerId === profile.id
      );
      if (idx === -1) {
        res.status(404).json({ error: 'Slot not found.' });
        return;
      }
      if (db.slots[idx].isBooked) {
        res.status(409).json({ error: 'Cannot delete a slot with an active booking.' });
        return;
      }
      db.slots.splice(idx, 1);
      saveDb(db);
      res.json({ deleted: true });
    }
  );

  app.patch(
    '/api/lawyer/bookings/:bookingId/prep-notes',
    requireAuth,
    requireRole('lawyer'),
    (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const lawyer = db.lawyers.find((l) => l.userId === req.auth!.userId);
      const booking = db.bookings.find((b) => b.id === req.params.bookingId);
      if (!lawyer || !booking || booking.lawyerId !== lawyer.id) {
        res.status(404).json({ error: 'Booking not found for this advocate.' });
        return;
      }
      booking.lawyerPrepNotes = String(req.body.lawyerPrepNotes || '').trim();
      booking.updatedAt = new Date().toISOString();
      saveDb(db);
      res.json({ booking });
    }
  );

  // =========================================================================
  // BOOKINGS & STATE LIFECYCLE
  // =========================================================================
  app.get('/api/bookings', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    if (req.auth!.role === 'citizen') {
      const bookings = db.bookings.filter((b) => b.citizenId === req.auth!.userId);
      res.json({ bookings });
      return;
    }
    if (req.auth!.role === 'lawyer') {
      const lawyer = db.lawyers.find((l) => l.userId === req.auth!.userId);
      const bookings = lawyer ? db.bookings.filter((b) => b.lawyerId === lawyer.id) : [];
      const openSlots = lawyer
        ? db.slots.filter((s) => s.lawyerId === lawyer.id && !s.isBooked)
        : [];
      res.json({ bookings, openSlots });
      return;
    }
    res.json({ bookings: db.bookings });
  });

  app.post('/api/bookings', requireAuth, requireRole('citizen'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const { lawyerId, slotId, practiceArea, consentGiven, caseSummary, notes } = req.body;

    const citizen = db.users.find((u) => u.id === req.auth!.userId);
    const lawyer = db.lawyers.find((l) => l.id === lawyerId && l.verified);
    const slot = db.slots.find((s) => s.id === slotId && s.lawyerId === lawyerId && !s.isBooked);

    if (!citizen || !lawyer) {
      res.status(404).json({ error: 'Verified lawyer not found.' });
      return;
    }
    if (!slot) {
      res.status(409).json({ error: 'Selected time slot is no longer available.' });
      return;
    }

    slot.isBooked = true;
    const now = new Date().toISOString();
    const sharedSummary = consentGiven
      ? String(caseSummary || 'General legal consultation requested.').trim()
      : 'Summary withheld by citizen (privacy preference).';

    const booking: Booking = {
      id: `bkg_${Date.now()}`,
      citizenId: citizen.id,
      citizenName: citizen.name,
      lawyerId: lawyer.id,
      lawyerName: lawyer.name,
      slotId: slot.id,
      slotLabel: `${slot.date} · ${slot.startTime}–${slot.endTime} (${slot.mode})`,
      practiceArea: practiceArea || lawyer.practiceAreas[0] || 'Civil & Property',
      status: 'Pending',
      consentGiven: Boolean(consentGiven),
      caseSummary: sharedSummary,
      notes: notes ? String(notes).trim() : undefined,
      createdAt: now,
      updatedAt: now,
      notifications: [
        {
          id: `not_${Date.now()}`,
          message: consentGiven
            ? 'Consultation requested with consented AI case summary.'
            : 'Consultation requested (case summary kept private).',
          timestamp: now,
          actor: 'citizen',
        },
      ],
    };

    db.bookings.unshift(booking);
    saveDb(db);
    res.status(201).json({ booking });
  });

  app.patch('/api/bookings/:bookingId/transition', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const booking = db.bookings.find((b) => b.id === req.params.bookingId);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }

    const { action, proposedSlotId } = req.body as {
      action:
        | 'accept'
        | 'decline'
        | 'reschedule'
        | 'agree_reschedule'
        | 'reject_reschedule'
        | 'complete'
        | 'cancel';
      proposedSlotId?: string;
    };

    const actorRole = req.auth!.role;
    const lawyer =
      actorRole === 'lawyer' ? db.lawyers.find((l) => l.userId === req.auth!.userId) : undefined;

    if (actorRole === 'citizen' && booking.citizenId !== req.auth!.userId) {
      res.status(403).json({ error: 'Not authorized for this booking.' });
      return;
    }
    if (actorRole === 'lawyer' && (!lawyer || booking.lawyerId !== lawyer.id)) {
      res.status(403).json({ error: 'Not authorized for this booking.' });
      return;
    }

    if (['Declined', 'Completed', 'Cancelled'].includes(booking.status)) {
      res.status(409).json({ error: `Booking is already in final state: ${booking.status}.` });
      return;
    }

    const now = new Date().toISOString();

    if (action === 'accept' && actorRole === 'lawyer' && booking.status === 'Pending') {
      booking.status = 'Accepted';
      booking.notifications.unshift({
        id: `not_${Date.now()}`,
        message: `${booking.lawyerName} accepted the consultation slot.`,
        timestamp: now,
        actor: 'lawyer',
      });
    } else if (action === 'decline' && actorRole === 'lawyer' && booking.status === 'Pending') {
      booking.status = 'Declined';
      const slot = db.slots.find((s) => s.id === booking.slotId);
      if (slot) slot.isBooked = false;
      booking.notifications.unshift({
        id: `not_${Date.now()}`,
        message: `${booking.lawyerName} declined this consultation request.`,
        timestamp: now,
        actor: 'lawyer',
      });
    } else if (action === 'reschedule' && actorRole === 'lawyer' && booking.status === 'Pending') {
      const newSlot = db.slots.find(
        (s) => s.id === proposedSlotId && s.lawyerId === booking.lawyerId && !s.isBooked
      );
      if (!newSlot) {
        res.status(400).json({ error: 'Please select an available slot to propose.' });
        return;
      }
      newSlot.isBooked = true;
      booking.proposedSlotId = newSlot.id;
      booking.proposedSlotLabel = `${newSlot.date} · ${newSlot.startTime}–${newSlot.endTime} (${newSlot.mode})`;
      booking.status = 'Rescheduled';
      booking.notifications.unshift({
        id: `not_${Date.now()}`,
        message: `${booking.lawyerName} proposed a new slot: ${booking.proposedSlotLabel}.`,
        timestamp: now,
        actor: 'lawyer',
      });
    } else if (
      action === 'agree_reschedule' &&
      actorRole === 'citizen' &&
      booking.status === 'Rescheduled'
    ) {
      const oldSlot = db.slots.find((s) => s.id === booking.slotId);
      if (oldSlot) oldSlot.isBooked = false;
      if (booking.proposedSlotId && booking.proposedSlotLabel) {
        booking.slotId = booking.proposedSlotId;
        booking.slotLabel = booking.proposedSlotLabel;
        booking.proposedSlotId = undefined;
        booking.proposedSlotLabel = undefined;
      }
      booking.status = 'Accepted';
      booking.notifications.unshift({
        id: `not_${Date.now()}`,
        message: `${booking.citizenName} confirmed the rescheduled slot.`,
        timestamp: now,
        actor: 'citizen',
      });
    } else if (
      action === 'reject_reschedule' &&
      actorRole === 'citizen' &&
      booking.status === 'Rescheduled'
    ) {
      const oldSlot = db.slots.find((s) => s.id === booking.slotId);
      if (oldSlot) oldSlot.isBooked = false;
      if (booking.proposedSlotId) {
        const propSlot = db.slots.find((s) => s.id === booking.proposedSlotId);
        if (propSlot) propSlot.isBooked = false;
      }
      booking.status = 'Cancelled';
      booking.notifications.unshift({
        id: `not_${Date.now()}`,
        message: `${booking.citizenName} declined the proposed reschedule.`,
        timestamp: now,
        actor: 'citizen',
      });
    } else if (action === 'complete' && booking.status === 'Accepted') {
      booking.status = 'Completed';
      booking.notifications.unshift({
        id: `not_${Date.now()}`,
        message: 'Consultation marked as completed.',
        timestamp: now,
        actor: actorRole,
      });
    } else if (action === 'cancel' && (booking.status === 'Pending' || booking.status === 'Accepted')) {
      const slot = db.slots.find((s) => s.id === booking.slotId);
      if (slot) slot.isBooked = false;
      booking.status = 'Cancelled';
      booking.notifications.unshift({
        id: `not_${Date.now()}`,
        message: `Booking cancelled by ${actorRole}.`,
        timestamp: now,
        actor: actorRole,
      });
    } else {
      res.status(400).json({
        error: `Invalid transition '${action}' from state '${booking.status}' for role '${actorRole}'.`,
      });
      return;
    }

    booking.updatedAt = now;
    saveDb(db);
    res.json({ booking });
  });

  // =========================================================================
  // ADMIN PANEL WITH GRANULAR ACCESS LEVELS & FILE UPLOAD INGESTION
  // =========================================================================
  app.get('/api/admin/overview', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const adminUser = db.users.find((u) => u.id === req.auth?.userId);
    res.json({
      adminLevel: adminUser?.adminLevel ?? 'super_admin',
      adminTitle: adminUser?.adminTitle ?? 'Platform Admin',
      lawyers: db.lawyers,
      legalSources: db.legalSources,
      weights: db.weights,
      stats: {
        totalUsers: db.users.length,
        totalLawyers: db.lawyers.length,
        verifiedLawyers: db.lawyers.filter((l) => l.verified).length,
        pendingLawyers: db.lawyers.filter((l) => l.verificationStatus === 'Pending').length,
        totalQueries: db.queries.length,
        urgentQueries: db.queries.filter((q) => q.urgent).length,
        totalBookings: db.bookings.length,
        activeBookings: db.bookings.filter((b) =>
          ['Pending', 'Rescheduled', 'Accepted'].includes(b.status)
        ).length,
        totalSources: db.legalSources.length,
      },
      recentQueries: db.queries.slice(0, 12).map((q) => ({
        id: q.id,
        category: q.category,
        language: q.language,
        urgent: q.urgent,
        inputMode: q.inputMode,
        confidence: q.response.confidence,
        createdAt: q.createdAt,
        snippet: q.text.slice(0, 120),
      })),
    });
  });

  app.patch(
    '/api/admin/lawyers/:lawyerId/verify',
    requireAuth,
    requireAdminLevel('verification_admin'),
    (req, res) => {
      const db = getDb();
      const lawyer = db.lawyers.find((l) => l.id === req.params.lawyerId);
      if (!lawyer) {
        res.status(404).json({ error: 'Lawyer profile not found.' });
        return;
      }
      const { status } = req.body as { status: 'Verified' | 'Pending' | 'Suspended' };
      if (!['Verified', 'Pending', 'Suspended'].includes(status)) {
        res.status(400).json({ error: 'Invalid verification status.' });
        return;
      }
      lawyer.verificationStatus = status;
      lawyer.verified = status === 'Verified';
      if (status === 'Verified') {
        lawyer.verifiedAt = new Date().toISOString();
      }
      saveDb(db);
      res.json({ lawyer });
    }
  );

  app.post(
    '/api/admin/sources',
    requireAuth,
    requireAdminLevel('kb_admin'),
    (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const { category, actName, section, title, summaryEn, summaryHi, summaryMr, summaryTe, keywords } =
        req.body;
      if (!category || !actName || !section || !title || !summaryEn) {
        res.status(400).json({
          error: 'Category, act name, section, title, and English summary are required.',
        });
        return;
      }

      const adminUser = db.users.find((u) => u.id === req.auth!.userId);
      const newSource: LegalSource = {
        id: `src_${Date.now()}`,
        category,
        actName: String(actName).trim(),
        section: String(section).trim(),
        title: String(title).trim(),
        summaryEn: String(summaryEn).trim(),
        summaryHi: String(summaryHi || summaryEn).trim(),
        summaryMr: summaryMr ? String(summaryMr).trim() : undefined,
        summaryTe: summaryTe ? String(summaryTe).trim() : undefined,
        keywords: Array.isArray(keywords)
          ? keywords
          : String(keywords || '')
              .split(',')
              .map((k) => k.trim())
              .filter(Boolean),
        versionNumber: 1,
        versionDate: new Date().toISOString().slice(0, 10),
        updatedBy: adminUser?.name || 'Platform Admin',
      };

      db.legalSources.unshift(newSource);
      saveDb(db);
      res.status(201).json({ source: newSource });
    }
  );

  app.patch(
    '/api/admin/sources/:sourceId',
    requireAuth,
    requireAdminLevel('kb_admin'),
    (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const source = db.legalSources.find((s) => s.id === req.params.sourceId);
      if (!source) {
        res.status(404).json({ error: 'Legal source not found.' });
        return;
      }

      const adminUser = db.users.find((u) => u.id === req.auth!.userId);
      const { actName, section, title, summaryEn, summaryHi, summaryMr, summaryTe, keywords } =
        req.body;
      if (actName) source.actName = String(actName).trim();
      if (section) source.section = String(section).trim();
      if (title) source.title = String(title).trim();
      if (summaryEn) source.summaryEn = String(summaryEn).trim();
      if (summaryHi) source.summaryHi = String(summaryHi).trim();
      if (summaryMr !== undefined) source.summaryMr = String(summaryMr).trim();
      if (summaryTe !== undefined) source.summaryTe = String(summaryTe).trim();
      if (keywords !== undefined) {
        source.keywords = Array.isArray(keywords)
          ? keywords
          : String(keywords)
              .split(',')
              .map((k) => k.trim())
              .filter(Boolean);
      }

      source.versionNumber += 1;
      source.versionDate = new Date().toISOString().slice(0, 10);
      source.updatedBy = adminUser?.name || 'Platform Admin';

      saveDb(db);
      res.json({ source });
    }
  );

  // Admin File Upload -> Extract & Ingest Versioned Legal Sources
  app.post(
    '/api/admin/sources/upload',
    requireAuth,
    requireAdminLevel('kb_admin'),
    async (req: AuthenticatedRequest, res) => {
      try {
        const { fileName, mimeType, base64Data, textContent } = req.body as {
          fileName: string;
          mimeType: string;
          base64Data?: string;
          textContent?: string;
        };
        if (!fileName || (!base64Data && !textContent)) {
          res.status(400).json({ error: 'Please select a legal rule file (.pdf, .txt, .md, .json, .csv).' });
          return;
        }

        const db = getDb();
        const adminUser = db.users.find((u) => u.id === req.auth!.userId);
        const today = new Date().toISOString().slice(0, 10);

        let drafts: Array<{
          category: PracticeCategory;
          actName: string;
          section: string;
          title: string;
          summaryEn: string;
          summaryHi: string;
          summaryMr?: string;
          summaryTe?: string;
          keywords: string[];
        }> = [];

        // If structured JSON upload matches LegalSource array directly
        if (fileName.toLowerCase().endsWith('.json') && textContent) {
          try {
            const parsed = JSON.parse(textContent);
            const arr = Array.isArray(parsed) ? parsed : [parsed];
            if (arr.length > 0 && arr[0].actName && arr[0].summaryEn) {
              drafts = arr.map((item) => ({
                category: item.category || 'Civil & Property',
                actName: String(item.actName),
                section: String(item.section || 'General Provision'),
                title: String(item.title || item.actName),
                summaryEn: String(item.summaryEn),
                summaryHi: String(item.summaryHi || item.summaryEn),
                summaryMr: item.summaryMr ? String(item.summaryMr) : undefined,
                summaryTe: item.summaryTe ? String(item.summaryTe) : undefined,
                keywords: Array.isArray(item.keywords) ? item.keywords : [],
              }));
            }
          } catch {
            // Fall through to Gemini extraction if unstructured JSON
          }
        }

        if (drafts.length === 0) {
          drafts = await extractLegalSourcesFromFile({
            fileName,
            mimeType: mimeType || 'text/plain',
            base64Data,
            textContent,
          });
        }

        const createdOrUpdated: LegalSource[] = [];
        for (const d of drafts) {
          const existing = db.legalSources.find(
            (s) =>
              s.actName.toLowerCase() === d.actName.toLowerCase() &&
              s.section.toLowerCase() === d.section.toLowerCase()
          );
          if (existing) {
            existing.title = d.title;
            existing.summaryEn = d.summaryEn;
            existing.summaryHi = d.summaryHi;
            if (d.summaryMr) existing.summaryMr = d.summaryMr;
            if (d.summaryTe) existing.summaryTe = d.summaryTe;
            existing.keywords = Array.from(new Set([...existing.keywords, ...d.keywords]));
            existing.versionNumber += 1;
            existing.versionDate = today;
            existing.updatedBy = adminUser?.name || 'Platform Admin';
            existing.sourceFileName = fileName;
            createdOrUpdated.push(existing);
          } else {
            const fresh: LegalSource = {
              id: `src_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
              category: d.category,
              actName: d.actName,
              section: d.section,
              title: d.title,
              summaryEn: d.summaryEn,
              summaryHi: d.summaryHi,
              summaryMr: d.summaryMr,
              summaryTe: d.summaryTe,
              keywords: d.keywords,
              versionNumber: 1,
              versionDate: today,
              updatedBy: adminUser?.name || 'Platform Admin',
              sourceFileName: fileName,
            };
            db.legalSources.unshift(fresh);
            createdOrUpdated.push(fresh);
          }
        }

        saveDb(db);
        res.status(201).json({
          importedCount: createdOrUpdated.length,
          sources: createdOrUpdated,
        });
      } catch (err) {
        console.error('Upload KB error:', err);
        const message = err instanceof Error ? err.message : 'Failed to process uploaded legal file.';
        res.status(500).json({ error: message });
      }
    }
  );

  app.put(
    '/api/admin/weights',
    requireAuth,
    requireAdminLevel('kb_admin'),
    (req, res) => {
      const db = getDb();
      const incoming = req.body as Partial<MatchingWeights>;
      const next: MatchingWeights = {
        practiceArea: Number(incoming.practiceArea ?? db.weights.practiceArea),
        feeFit: Number(incoming.feeFit ?? db.weights.feeFit),
        language: Number(incoming.language ?? db.weights.language),
        availability: Number(incoming.availability ?? db.weights.availability),
        location: Number(incoming.location ?? db.weights.location),
        ratingExperience: Number(incoming.ratingExperience ?? db.weights.ratingExperience),
      };

      const sum =
        next.practiceArea +
        next.feeFit +
        next.language +
        next.availability +
        next.location +
        next.ratingExperience;

      if (Math.abs(sum - 1) > 0.02) {
        res.status(400).json({
          error: `Weights must sum to 100% (currently ${Math.round(sum * 100)}%).`,
        });
        return;
      }

      db.weights = next;
      saveDb(db);
      res.json({ weights: db.weights });
    }
  );

  // =========================================================================
  // VITE / STATIC SERVING
  // =========================================================================
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NyayaVoice server listening on http://localhost:${PORT}`);
  });
}

startServer();
