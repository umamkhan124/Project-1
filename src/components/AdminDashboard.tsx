import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  Edit3,
  FileUp,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { PRACTICE_CATEGORIES } from '../i18n/translations';
import type {
  AdminLevel,
  LawyerProfile,
  LegalSource,
  MatchingWeights,
  PracticeCategory,
  SafeUser,
  SupportedLanguage,
} from '../types';

interface AdminDashboardProps {
  user: SafeUser;
  language: SupportedLanguage;
  activeTab: 'verify' | 'knowledge' | 'weights' | 'overview';
}

interface OverviewPayload {
  adminLevel: AdminLevel;
  adminTitle: string;
  lawyers: LawyerProfile[];
  legalSources: LegalSource[];
  weights: MatchingWeights;
  stats: {
    totalUsers: number;
    totalLawyers: number;
    verifiedLawyers: number;
    pendingLawyers: number;
    totalQueries: number;
    urgentQueries: number;
    totalBookings: number;
    activeBookings: number;
    totalSources: number;
  };
  recentQueries: Array<{
    id: string;
    category: string;
    language: string;
    urgent: boolean;
    inputMode: string;
    confidence: string;
    createdAt: string;
    snippet: string;
  }>;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = String(reader.result || '');
      resolve(res.includes(',') ? res.split(',')[1] : res);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function AdminDashboard({ user, activeTab }: AdminDashboardProps) {
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [verifyFilter, setVerifyFilter] = useState<'All' | 'Pending' | 'Verified' | 'Suspended'>('All');

  const [kbSearch, setKbSearch] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [editingSource, setEditingSource] = useState<LegalSource | null>(null);
  const [showNewSourceForm, setShowNewSourceForm] = useState(false);
  const [srcCategory, setSrcCategory] = useState<PracticeCategory>('Tenancy & Rent');
  const [srcActName, setSrcActName] = useState('');
  const [srcSection, setSrcSection] = useState('');
  const [srcTitle, setSrcTitle] = useState('');
  const [srcSummaryEn, setSrcSummaryEn] = useState('');
  const [srcSummaryHi, setSrcSummaryHi] = useState('');
  const [srcSummaryMr, setSrcSummaryMr] = useState('');
  const [srcSummaryTe, setSrcSummaryTe] = useState('');
  const [srcKeywords, setSrcKeywords] = useState('');

  const [weightsPct, setWeightsPct] = useState({
    practiceArea: 35,
    feeFit: 25,
    language: 15,
    availability: 10,
    location: 10,
    ratingExperience: 5,
  });

  useEffect(() => {
    loadOverview();
  }, [user.id]);

  async function loadOverview() {
    setLoading(true);
    try {
      const res = await apiRequest<OverviewPayload>('/api/admin/overview');
      setData(res);
      setWeightsPct({
        practiceArea: Math.round(res.weights.practiceArea * 100),
        feeFit: Math.round(res.weights.feeFit * 100),
        language: Math.round(res.weights.language * 100),
        availability: Math.round(res.weights.availability * 100),
        location: Math.round(res.weights.location * 100),
        ratingExperience: Math.round(res.weights.ratingExperience * 100),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin overview.');
    } finally {
      setLoading(false);
    }
  }

  const adminLevel: AdminLevel = data?.adminLevel ?? user.adminLevel ?? 'super_admin';
  const canVerify = adminLevel === 'super_admin' || adminLevel === 'verification_admin';
  const canEditKbAndWeights = adminLevel === 'super_admin' || adminLevel === 'kb_admin';

  async function handleVerifyLawyer(
    lawyerId: string,
    status: 'Verified' | 'Pending' | 'Suspended'
  ) {
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/api/admin/lawyers/${lawyerId}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadOverview();
      setFeedback(`Lawyer status updated to ${status}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update verification.');
    }
  }

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setFeedback('');
    setUploadingFile(true);
    try {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const payload = isPdf
        ? {
            fileName: file.name,
            mimeType: 'application/pdf',
            base64Data: await readFileAsBase64(file),
          }
        : {
            fileName: file.name,
            mimeType: file.type || 'text/plain',
            textContent: await file.text(),
          };

      const res = await apiRequest<{ importedCount: number; sources: LegalSource[] }>(
        '/api/admin/sources/upload',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
      await loadOverview();
      setFeedback(
        `Processed "${file.name}" and ingested ${res.importedCount} versioned statutory provision(s) into the Legal Knowledge Base.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload legal rule file.');
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function startEditSource(src: LegalSource) {
    setEditingSource(src);
    setShowNewSourceForm(true);
    setSrcCategory(src.category);
    setSrcActName(src.actName);
    setSrcSection(src.section);
    setSrcTitle(src.title);
    setSrcSummaryEn(src.summaryEn);
    setSrcSummaryHi(src.summaryHi);
    setSrcSummaryMr(src.summaryMr ?? '');
    setSrcSummaryTe(src.summaryTe ?? '');
    setSrcKeywords(src.keywords.join(', '));
  }

  function startNewSource() {
    setEditingSource(null);
    setShowNewSourceForm(true);
    setSrcCategory('Tenancy & Rent');
    setSrcActName('');
    setSrcSection('');
    setSrcTitle('');
    setSrcSummaryEn('');
    setSrcSummaryHi('');
    setSrcSummaryMr('');
    setSrcSummaryTe('');
    setSrcKeywords('');
  }

  async function handleSaveSource(e: FormEvent) {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const bodyPayload = {
        category: srcCategory,
        actName: srcActName,
        section: srcSection,
        title: srcTitle,
        summaryEn: srcSummaryEn,
        summaryHi: srcSummaryHi,
        summaryMr: srcSummaryMr || undefined,
        summaryTe: srcSummaryTe || undefined,
        keywords: srcKeywords,
      };
      if (editingSource) {
        await apiRequest(`/api/admin/sources/${editingSource.id}`, {
          method: 'PATCH',
          body: JSON.stringify(bodyPayload),
        });
        setFeedback(`Published new version of ${srcActName}.`);
      } else {
        await apiRequest('/api/admin/sources', {
          method: 'POST',
          body: JSON.stringify(bodyPayload),
        });
        setFeedback(`Added new legal source: ${srcActName}.`);
      }
      setShowNewSourceForm(false);
      setEditingSource(null);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save legal source.');
    }
  }

  async function handleSaveWeights(e: FormEvent) {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await apiRequest('/api/admin/weights', {
        method: 'PUT',
        body: JSON.stringify({
          practiceArea: weightsPct.practiceArea / 100,
          feeFit: weightsPct.feeFit / 100,
          language: weightsPct.language / 100,
          availability: weightsPct.availability / 100,
          location: weightsPct.location / 100,
          ratingExperience: weightsPct.ratingExperience / 100,
        }),
      });
      await loadOverview();
      setFeedback('Recommendation engine weights updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save weights.');
    }
  }

  const weightSum =
    weightsPct.practiceArea +
    weightsPct.feeFit +
    weightsPct.language +
    weightsPct.availability +
    weightsPct.location +
    weightsPct.ratingExperience;

  if (loading || !data) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
        Loading admin workspace...
      </div>
    );
  }

  const filteredLawyers = data.lawyers.filter((l) =>
    verifyFilter === 'All' ? true : l.verificationStatus === verifyFilter
  );

  const filteredSources = data.legalSources.filter((s) => {
    if (!kbSearch.trim()) return true;
    const q = kbSearch.toLowerCase();
    return (
      s.actName.toLowerCase().includes(q) ||
      s.title.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      s.section.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Admin Access Level Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[var(--nv-primary)] shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-[var(--nv-ink)]">
              {user.name} · {data.adminTitle}
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              {adminLevel === 'super_admin'
                ? 'Full Governance Permissions: Lawyer Verification, Knowledge Base File Ingestion & Versioning, and Ranking Weights.'
                : adminLevel === 'verification_admin'
                ? 'Verification & Compliance Scope: Authorized to verify or suspend advocates and audit queries. Knowledge Base & Weights are read-only.'
                : 'Knowledge Base & Ranking Scope: Authorized to upload legal files, version statutory rules, and tune ranking weights. Verification is read-only.'}
            </p>
          </div>
        </div>
        <div className="text-xs font-mono text-slate-500 shrink-0">{adminLevel}</div>
      </div>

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

      {/* TAB 1: LAWYER VERIFICATION QUEUE */}
      {activeTab === 'verify' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h1 className="font-display text-2xl font-semibold text-[var(--nv-ink)]">
                Lawyer Verification Queue
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Only verified advocates appear in Citizen search results and bookings.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
              {(['All', 'Pending', 'Verified', 'Suspended'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setVerifyFilter(status)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    verifyFilter === status
                      ? 'bg-white text-[var(--nv-ink)] shadow-sm'
                      : 'text-slate-600 hover:text-[var(--nv-ink)]'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {!canVerify && (
            <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-xs text-[var(--nv-ink)] flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#B47B08] shrink-0" />
              <span>
                Read-only view: Lawyer verification actions require Verification Admin (R Keerthana Sai) or Super Admin (Umam Khan).
              </span>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">Advocate</th>
                  <th className="py-2.5 pr-4 font-medium">Bar Council ID</th>
                  <th className="py-2.5 pr-4 font-medium">City & Fee</th>
                  <th className="py-2.5 pr-4 font-medium">Practice Areas</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLawyers.map((lawyer) => (
                  <tr key={lawyer.id}>
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-[var(--nv-ink)]">{lawyer.name}</div>
                      <div className="text-xs text-slate-500">{lawyer.email}</div>
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs tabular-nums text-slate-700">
                      {lawyer.barCouncilId}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-700 tabular-nums">
                      <div>{lawyer.city}</div>
                      <div className="font-mono text-slate-500">
                        ₹{lawyer.feeMin.toLocaleString('en-IN')}–₹{lawyer.feeMax.toLocaleString('en-IN')}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600 max-w-xs">
                      {lawyer.practiceAreas.join(', ')}
                    </td>
                    <td className="py-3 pr-4 text-xs font-semibold">
                      {lawyer.verificationStatus === 'Verified' && (
                        <span className="text-[#15803D]">Verified</span>
                      )}
                      {lawyer.verificationStatus === 'Pending' && (
                        <span className="text-[#B47B08]">Pending Review</span>
                      )}
                      {lawyer.verificationStatus === 'Suspended' && (
                        <span className="text-red-700">Suspended</span>
                      )}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      {canVerify ? (
                        <div className="inline-flex items-center gap-2">
                          {lawyer.verificationStatus !== 'Verified' && (
                            <button
                              type="button"
                              onClick={() => handleVerifyLawyer(lawyer.id, 'Verified')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Verify</span>
                            </button>
                          )}
                          {lawyer.verificationStatus !== 'Suspended' && (
                            <button
                              type="button"
                              onClick={() => handleVerifyLawyer(lawyer.id, 'Suspended')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-lg"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Suspend</span>
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Read-only</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: VERSIONED LEGAL KNOWLEDGE BASE + FILE UPLOAD */}
      {activeTab === 'knowledge' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h1 className="font-display text-2xl font-semibold text-[var(--nv-ink)]">
                  Versioned Legal Knowledge Base
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Upload legal rule files (.pdf, .txt, .md, .json, .csv) or manually add and version statutory provisions.
                </p>
              </div>
              {canEditKbAndWeights && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.txt,.md,.json,.csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingFile}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[var(--nv-accent-text)] bg-[var(--nv-accent)] hover:bg-[var(--nv-accent-hover)] rounded-lg whitespace-nowrap"
                  >
                    <FileUp className="w-4 h-4" />
                    <span>{uploadingFile ? 'Extracting Rules...' : 'Upload Legal Rule File'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={startNewSource}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[var(--nv-primary)] hover:bg-[var(--nv-primary-hover)] rounded-lg whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Legal Source</span>
                  </button>
                </div>
              )}
            </div>

            {!canEditKbAndWeights && (
              <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-xs text-[var(--nv-ink)] flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#B47B08] shrink-0" />
                <span>
                  Read-only view: Uploading or editing Legal Knowledge Base rules requires Knowledge Base Admin (Shivani Chandrol) or Super Admin (Umam Khan).
                </span>
              </div>
            )}

            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={kbSearch}
                onChange={(e) => setKbSearch(e.target.value)}
                placeholder="Search acts, sections, or categories..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[var(--nv-primary)]"
              />
            </div>

            {showNewSourceForm && canEditKbAndWeights && (
              <form
                onSubmit={handleSaveSource}
                className="p-5 bg-[#F8FAFC] border border-slate-300 rounded-xl space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[var(--nv-ink)]">
                    {editingSource
                      ? `Publish New Version (v${editingSource.versionNumber + 1}) — ${editingSource.actName}`
                      : 'Add New Legal Source'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowNewSourceForm(false)}
                    className="text-xs text-slate-500 hover:text-slate-800"
                  >
                    Close
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                    <select
                      value={srcCategory}
                      onChange={(e) => setSrcCategory(e.target.value as PracticeCategory)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    >
                      {PRACTICE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Act Name</label>
                    <input
                      type="text"
                      required
                      value={srcActName}
                      onChange={(e) => setSrcActName(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Section(s)</label>
                    <input
                      type="text"
                      required
                      value={srcSection}
                      onChange={(e) => setSrcSection(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
                    <input
                      type="text"
                      required
                      value={srcTitle}
                      onChange={(e) => setSrcTitle(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Retrieval Keywords (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={srcKeywords}
                      onChange={(e) => setSrcKeywords(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Summary (English)
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={srcSummaryEn}
                      onChange={(e) => setSrcSummaryEn(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Summary (Hindi)
                    </label>
                    <textarea
                      rows={2}
                      value={srcSummaryHi}
                      onChange={(e) => setSrcSummaryHi(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Summary (Marathi)
                    </label>
                    <textarea
                      rows={2}
                      value={srcSummaryMr}
                      onChange={(e) => setSrcSummaryMr(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Summary (Telugu)
                    </label>
                    <textarea
                      rows={2}
                      value={srcSummaryTe}
                      onChange={(e) => setSrcSummaryTe(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
                  >
                    {editingSource ? 'Publish Versioned Update' : 'Save Legal Source'}
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-slate-200">
              {filteredSources.map((src) => (
                <div key={src.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[var(--nv-primary)]">{src.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">v{src.versionNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{src.versionDate}</span>
                      <span aria-hidden="true">·</span>
                      <span>{src.section}</span>
                      <span aria-hidden="true">·</span>
                      <span>Updated by {src.updatedBy}</span>
                      {src.sourceFileName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">File: {src.sourceFileName}</span>
                        </>
                      )}
                    </div>
                    {canEditKbAndWeights && (
                      <button
                        type="button"
                        onClick={() => startEditSource(src)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--nv-ink)] hover:text-[var(--nv-primary)] self-start"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit & Publish New Version</span>
                      </button>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--nv-ink)]">
                    {src.actName} — {src.title}
                  </h3>
                  <p className="text-xs text-slate-700 leading-relaxed">{src.summaryEn}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{src.summaryHi}</p>
                  {src.summaryMr && (
                    <p className="text-xs text-slate-600 leading-relaxed">{src.summaryMr}</p>
                  )}
                  {src.summaryTe && (
                    <p className="text-xs text-slate-600 leading-relaxed">{src.summaryTe}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: RECOMMENDATION WEIGHTS CONFIGURATOR */}
      {activeTab === 'weights' && (
        <form
          onSubmit={handleSaveWeights}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 max-w-2xl"
        >
          <div className="pb-4 border-b border-slate-200">
            <h1 className="font-display text-2xl font-semibold text-[var(--nv-ink)]">
              Lawyer Matching Weight Configuration
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Controls the weighted formula Score = 100 × Σ (wᵢ × sᵢ) applied after hard verification filters.
            </p>
          </div>

          {!canEditKbAndWeights && (
            <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-xs text-[var(--nv-ink)] flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#B47B08] shrink-0" />
              <span>
                Read-only view: Weight tuning requires Knowledge Base & Ranking Admin (Shivani Chandrol) or Super Admin (Umam Khan).
              </span>
            </div>
          )}

          <div className="space-y-4">
            {(
              [
                ['practiceArea', 'Practice Area Match'],
                ['feeFit', 'Fee Fit (Budget Alignment)'],
                ['language', 'Language Fluency'],
                ['availability', 'Open Slot Availability'],
                ['location', 'City / Location Match'],
                ['ratingExperience', 'Rating & Experience'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <label className="font-medium text-[var(--nv-ink)]">{label}</label>
                  <span className="font-mono font-semibold text-[var(--nv-ink)] tabular-nums">
                    {weightsPct[key]}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={60}
                  step={5}
                  disabled={!canEditKbAndWeights}
                  value={weightsPct[key]}
                  onChange={(e) =>
                    setWeightsPct((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                  }
                  className="w-full accent-[var(--nv-primary)]"
                />
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <div className="text-sm font-mono tabular-nums">
              Total Weight:{' '}
              <span className={weightSum === 100 ? 'text-[#15803D] font-semibold' : 'text-red-700 font-semibold'}>
                {weightSum}%
              </span>
              {weightSum !== 100 && ' (must equal 100%)'}
            </div>
            {canEditKbAndWeights && (
              <button
                type="submit"
                disabled={weightSum !== 100}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[var(--nv-primary)] hover:bg-[var(--nv-primary-hover)] rounded-lg disabled:opacity-50"
              >
                Save Matching Weights
              </button>
            )}
          </div>
        </form>
      )}

      {/* TAB 4: PLATFORM OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Verified Advocates', value: `${data.stats.verifiedLawyers} / ${data.stats.totalLawyers}` },
              { label: 'Curated Legal Sources', value: String(data.stats.totalSources) },
              { label: 'Citizen Queries Logged', value: String(data.stats.totalQueries) },
              { label: 'Urgent Escalations', value: String(data.stats.urgentQueries) },
            ].map((stat) => (
              <div key={stat.label} className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs text-slate-500">{stat.label}</div>
                <div className="font-mono text-2xl font-semibold text-[var(--nv-ink)] tabular-nums mt-1">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>

          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
              <ShieldCheck className="w-4 h-4 text-[#15803D]" />
              <h2 className="font-display text-lg font-semibold text-[var(--nv-ink)]">
                Recent Citizen Guidance Audit Log
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-4 font-medium">Category</th>
                    <th className="py-2 pr-4 font-medium">Input</th>
                    <th className="py-2 pr-4 font-medium">Confidence</th>
                    <th className="py-2 pr-4 font-medium">Urgent</th>
                    <th className="py-2 font-medium">Query Snippet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentQueries.map((q) => (
                    <tr key={q.id}>
                      <td className="py-2.5 pr-4 text-xs font-medium text-[var(--nv-ink)] whitespace-nowrap">
                        {q.category}
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-slate-600 whitespace-nowrap">
                        {q.inputMode} · {q.language.toUpperCase()}
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-slate-700 capitalize">
                        {q.confidence}
                      </td>
                      <td className="py-2.5 pr-4 text-xs font-medium">
                        {q.urgent ? (
                          <span className="text-red-700">Yes</span>
                        ) : (
                          <span className="text-slate-500">No</span>
                        )}
                      </td>
                      <td className="py-2.5 text-xs text-slate-600 max-w-md truncate">
                        {q.snippet}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
