import { useEffect, useState, type FormEvent } from 'react';
import {
  CalendarPlus,
  Check,
  Clock,
  FileText,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { PRACTICE_CATEGORIES } from '../i18n/translations';
import type {
  AvailabilitySlot,
  Booking,
  LawyerProfile,
  PracticeCategory,
  SupportedLanguage,
} from '../types';

interface LawyerDashboardProps {
  language: SupportedLanguage;
  activeTab: 'requests' | 'slots' | 'profile';
}

export function LawyerDashboard({ activeTab }: LawyerDashboardProps) {
  const [profile, setProfile] = useState<LawyerProfile | null>(null);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [reschedulingId, setReschedulingId] = useState<string | null>(null);
  const [proposedSlotId, setProposedSlotId] = useState('');
  const [prepDrafts, setPrepDrafts] = useState<Record<string, string>>({});

  const [slotDate, setSlotDate] = useState('2026-11-26');
  const [startTime, setStartTime] = useState('11:00');
  const [endTime, setEndTime] = useState('11:30');
  const [slotMode, setSlotMode] = useState<'Phone' | 'Video' | 'In-Person'>('Phone');

  const [city, setCity] = useState('');
  const [feeMin, setFeeMin] = useState('');
  const [feeMax, setFeeMax] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [languagesText, setLanguagesText] = useState('');
  const [practiceAreas, setPracticeAreas] = useState<PracticeCategory[]>([]);
  const [bio, setBio] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [meRes, bkgRes] = await Promise.all([
        apiRequest<{ profile: LawyerProfile; slots: AvailabilitySlot[] }>('/api/lawyer/me'),
        apiRequest<{ bookings: Booking[] }>('/api/bookings'),
      ]);
      setProfile(meRes.profile);
      setSlots(meRes.slots);
      setBookings(bkgRes.bookings);

      const drafts: Record<string, string> = {};
      for (const b of bkgRes.bookings) {
        drafts[b.id] = b.lawyerPrepNotes ?? '';
      }
      setPrepDrafts(drafts);

      setCity(meRes.profile.city);
      setFeeMin(String(meRes.profile.feeMin));
      setFeeMax(String(meRes.profile.feeMax));
      setExperienceYears(String(meRes.profile.experienceYears));
      setLanguagesText(meRes.profile.languages.join(', '));
      setPracticeAreas(meRes.profile.practiceAreas);
      setBio(meRes.profile.bio);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load lawyer dashboard.');
    } finally {
      setLoading(false);
    }
  }

  async function handleTransition(
    bookingId: string,
    action: 'accept' | 'decline' | 'reschedule' | 'complete' | 'cancel',
    slotIdToPropose?: string
  ) {
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/api/bookings/${bookingId}/transition`, {
        method: 'PATCH',
        body: JSON.stringify({ action, proposedSlotId: slotIdToPropose }),
      });
      setReschedulingId(null);
      setProposedSlotId('');
      await loadData();
      setFeedback('Consultation status updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update consultation.');
    }
  }

  async function handleSavePrepNotes(bookingId: string) {
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/api/lawyer/bookings/${bookingId}/prep-notes`, {
        method: 'PATCH',
        body: JSON.stringify({ lawyerPrepNotes: prepDrafts[bookingId] ?? '' }),
      });
      setFeedback('Private advocate preparation notes saved.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save preparation notes.');
    }
  }

  async function handleAddSlot(e: FormEvent) {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await apiRequest('/api/lawyer/slots', {
        method: 'POST',
        body: JSON.stringify({
          date: slotDate,
          startTime,
          endTime,
          mode: slotMode,
        }),
      });
      await loadData();
      setFeedback('Availability slot published.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add slot.');
    }
  }

  async function handleDeleteSlot(slotId: string) {
    setError('');
    try {
      await apiRequest(`/api/lawyer/slots/${slotId}`, { method: 'DELETE' });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete slot.');
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await apiRequest('/api/lawyer/me', {
        method: 'PATCH',
        body: JSON.stringify({
          city,
          feeMin: Number(feeMin),
          feeMax: Number(feeMax),
          experienceYears: Number(experienceYears),
          languages: languagesText
            .split(',')
            .map((l) => l.trim())
            .filter(Boolean),
          practiceAreas,
          bio,
        }),
      });
      await loadData();
      setFeedback('Advocate profile saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    }
  }

  function togglePracticeArea(area: PracticeCategory) {
    setPracticeAreas((prev) =>
      prev.includes(area) ? (prev.length > 1 ? prev.filter((a) => a !== area) : prev) : [...prev, area]
    );
  }

  const openSlots = slots.filter((s) => !s.isBooked);
  const pendingCount = bookings.filter((b) => b.status === 'Pending').length;
  const acceptedCount = bookings.filter((b) => b.status === 'Accepted').length;
  const completedCount = bookings.filter((b) => b.status === 'Completed').length;

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
        Loading lawyer workspace...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Advocate Practice Strip & Verification Banner */}
      {profile && (
        <div className="space-y-4">
          <div
            className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              profile.verified
                ? 'bg-white border-slate-200'
                : 'bg-amber-50 border-amber-300'
            }`}
          >
            <div className="flex items-start gap-3">
              {profile.verified ? (
                <ShieldCheck className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-[#B47B08] shrink-0 mt-0.5" />
              )}
              <div>
                <div className="text-sm font-semibold text-[var(--nv-ink)]">
                  {profile.name} · {profile.verificationStatus} Advocate
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  {profile.verified
                    ? `Bar Council ID ${profile.barCouncilId} verified by Admin. You appear in Citizen lawyer recommendations.`
                    : 'Your Bar Council credentials are awaiting Admin review before appearing in Citizen search.'}
                </p>
              </div>
            </div>
            <div className="text-xs font-mono text-slate-600 tabular-nums shrink-0">
              Fee Band: ₹{profile.feeMin.toLocaleString('en-IN')}–₹
              {profile.feeMax.toLocaleString('en-IN')}
            </div>
          </div>

          {/* Advocate Practice Summary KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Pending Requests</div>
              <div className="font-mono text-2xl font-semibold text-[var(--nv-ink)] tabular-nums mt-1">
                {pendingCount}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Confirmed Consultations</div>
              <div className="font-mono text-2xl font-semibold text-[#15803D] tabular-nums mt-1">
                {acceptedCount}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Open Time Slots</div>
              <div className="font-mono text-2xl font-semibold text-[var(--nv-primary)] tabular-nums mt-1">
                {openSlots.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Completed Sessions</div>
              <div className="font-mono text-2xl font-semibold text-[var(--nv-ink)] tabular-nums mt-1">
                {completedCount}
              </div>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 font-medium">
          {error}
        </div>
      )}
      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 font-medium">
          {feedback}
        </div>
      )}

      {/* TAB 1: CLIENT REQUESTS & ADVOCATE CASE PREP */}
      {activeTab === 'requests' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="pb-4 border-b border-slate-200">
            <h1 className="font-display text-2xl font-semibold text-[var(--nv-ink)]">
              Advocate Consultation Desk
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Review consented citizen case briefs, respond to slot requests, and maintain private preparation notes.
            </p>
          </div>

          {bookings.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No consultation requests assigned to your profile yet.
            </p>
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
                        {b.citizenName}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {b.status === 'Pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleTransition(b.id, 'accept')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Accept</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReschedulingId(b.id);
                              setProposedSlotId(openSlots[0]?.id || '');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[var(--nv-accent-text)] bg-[var(--nv-accent)] hover:bg-[var(--nv-accent-hover)] rounded-lg"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Reschedule</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTransition(b.id, 'decline')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 border border-red-300 hover:bg-red-50 rounded-lg"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Decline</span>
                          </button>
                        </>
                      )}

                      {b.status === 'Accepted' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleTransition(b.id, 'complete')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[var(--nv-primary)] hover:bg-[var(--nv-primary-hover)] rounded-lg"
                          >
                            Mark Completed
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTransition(b.id, 'cancel')}
                            className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-300 hover:text-red-700 rounded-lg"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {reschedulingId === b.id && (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                      <select
                        value={proposedSlotId}
                        onChange={(e) => setProposedSlotId(e.target.value)}
                        className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-mono"
                      >
                        {openSlots.length === 0 ? (
                          <option value="">No open slots — add a slot first</option>
                        ) : (
                          openSlots.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.date} · {s.startTime}–{s.endTime} ({s.mode})
                            </option>
                          ))
                        )}
                      </select>
                      <button
                        type="button"
                        disabled={!proposedSlotId}
                        onClick={() => handleTransition(b.id, 'reschedule', proposedSlotId)}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[var(--nv-primary)] rounded-lg disabled:opacity-50"
                      >
                        Propose Slot
                      </button>
                      <button
                        type="button"
                        onClick={() => setReschedulingId(null)}
                        className="px-3 py-2 text-xs text-slate-600"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-3.5 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs text-slate-700 space-y-1">
                      <div className="font-semibold text-[var(--nv-ink)]">
                        {b.consentGiven ? 'Consented Citizen Case Summary' : 'Summary Withheld by Citizen'}
                      </div>
                      <p>{b.caseSummary}</p>
                      {b.notes && <p className="text-slate-500">Citizen note: {b.notes}</p>}
                    </div>

                    <div className="p-3.5 bg-[#F8FAFC] border border-slate-200 rounded-lg text-xs space-y-2">
                      <div className="flex items-center gap-1.5 font-semibold text-[var(--nv-ink)]">
                        <FileText className="w-3.5 h-3.5 text-[var(--nv-primary)]" />
                        <span>Private Advocate Case Prep Notes</span>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={prepDrafts[b.id] ?? ''}
                          onChange={(e) =>
                            setPrepDrafts((prev) => ({ ...prev, [b.id]: e.target.value }))
                          }
                          placeholder="Statutory checklist or questions for client..."
                          className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                        />
                        <button
                          type="button"
                          onClick={() => handleSavePrepNotes(b.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[var(--nv-primary)] hover:bg-[var(--nv-primary-hover)] rounded-md shrink-0"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: AVAILABILITY SLOTS */}
      {activeTab === 'slots' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddSlot}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold text-[var(--nv-ink)]">
              Publish Consultation Slot
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
              <input
                type="date"
                required
                value={slotDate}
                onChange={(e) => setSlotDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Start</label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">End</label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mode</label>
              <select
                value={slotMode}
                onChange={(e) => setSlotMode(e.target.value as 'Phone' | 'Video' | 'In-Person')}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                <option value="Phone">Phone</option>
                <option value="Video">Video</option>
                <option value="In-Person">In-Person</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>Add Slot</span>
            </button>
          </form>

          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-lg font-semibold text-[var(--nv-ink)] pb-3 border-b border-slate-200">
              Configured Slots ({slots.length})
            </h2>
            <div className="overflow-x-auto mt-2">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-4 font-medium">Date</th>
                    <th className="py-2 pr-4 font-medium">Time</th>
                    <th className="py-2 pr-4 font-medium">Mode</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {slots.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 pr-4 font-mono text-xs tabular-nums">{s.date}</td>
                      <td className="py-2.5 pr-4 font-mono text-xs tabular-nums">
                        {s.startTime}–{s.endTime}
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-slate-700">{s.mode}</td>
                      <td className="py-2.5 pr-4 text-xs font-medium">
                        {s.isBooked ? (
                          <span className="text-[#B47B08]">Booked</span>
                        ) : (
                          <span className="text-[#15803D]">Open</span>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        {!s.isBooked && (
                          <button
                            type="button"
                            onClick={() => handleDeleteSlot(s.id)}
                            aria-label="Delete slot"
                            className="p-1.5 text-slate-400 hover:text-red-700 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: PROFILE EDITOR */}
      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 max-w-3xl"
        >
          <div className="pb-4 border-b border-slate-200">
            <h1 className="font-display text-2xl font-semibold text-[var(--nv-ink)]">
              Advocate Profile & Fee Structure
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Keep your consultation fee range, languages, and practice areas accurate for citizen matching.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Languages (comma-separated)
              </label>
              <input
                type="text"
                value={languagesText}
                onChange={(e) => setLanguagesText(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Min Fee (₹)</label>
              <input
                type="number"
                value={feeMin}
                onChange={(e) => setFeeMin(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Max Fee (₹)</label>
              <input
                type="number"
                value={feeMax}
                onChange={(e) => setFeeMax(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Experience (Yrs)</label>
              <input
                type="number"
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Practice Areas</label>
            <div className="flex flex-wrap gap-2">
              {PRACTICE_CATEGORIES.map((area) => {
                const active = practiceAreas.includes(area);
                return (
                  <button
                    key={area}
                    type="button"
                    onClick={() => togglePracticeArea(area)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      active
                        ? 'bg-[var(--nv-primary)] text-white border-[var(--nv-primary)]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {area}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Advocate Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
            >
              Save Profile Changes
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
