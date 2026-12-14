import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { resumeApi, applicationApi, documentApi } from '../services/api';
import ScoreGauge from '../components/ScoreGauge';
import ScoreBreakdown from '../components/ScoreBreakdown';
import RoadmapCard from '../components/RoadmapCard';
import MatchScoreBar from '../components/MatchScoreBar';
import {
  AlertTriangle, ChevronDown, ChevronUp, ArrowLeft, RefreshCw,
  FileText, Linkedin, Sparkles, ChevronRight,
} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';

// ── Severity colours ──────────────────────────────────────────────────────────
const severityStyle = {
  critical: { border: 'border-red-200 bg-red-50',    badge: 'bg-red-100 text-red-700' },
  major:    { border: 'border-yellow-200 bg-yellow-50', badge: 'bg-yellow-100 text-yellow-700' },
  minor:    { border: 'border-gray-200 bg-gray-50',   badge: 'bg-gray-100 text-gray-600' },
};

const SuggestionCard = ({ item }) => {
  const [open, setOpen] = useState(false);
  const st = severityStyle[item.severity] || severityStyle.minor;
  return (
    <div className={clsx('border rounded-xl transition-all', st.border)}>
      <button
        className="w-full flex items-start gap-3 p-4 text-left"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className={clsx('badge text-xs', st.badge)}>{item.severity}</span>
            {item.lineNumber > 0 && (
              <span className="text-xs text-gray-400">Line {item.lineNumber}</span>
            )}
          </div>
          <p className="text-sm text-gray-700 line-through decoration-red-400 leading-relaxed">
            {item.originalText}
          </p>
          <p className="text-xs text-gray-500 mt-1">{item.problem}</p>
        </div>
        <div className="flex-shrink-0 mt-0.5 text-gray-400">
          {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </button>
      {open && (
        <div className="px-4 pb-4 pt-0">
          <div className="border-t border-gray-200 pt-3">
            <p className="text-xs font-semibold text-green-700 mb-2">✅ Suggested rewrite</p>
            <p className="text-sm text-green-900 bg-green-50 rounded-lg p-3 leading-relaxed">
              {item.improvedRewrite}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

// ── Rejection reasons panel ───────────────────────────────────────────────────
const RejectionPanel = ({ reasons }) => {
  const [expanded, setExpanded] = useState(false);
  if (!reasons?.length) return null;

  const visible = expanded ? reasons : reasons.slice(0, 2);
  return (
    <div className="card border-red-200 bg-red-50">
      <button
        className="w-full flex items-center justify-between gap-2"
        onClick={() => setExpanded(e => !e)}
      >
        <div className="flex items-center gap-2">
          <AlertTriangle size={18} className="text-red-500 flex-shrink-0" />
          <h3 className="font-semibold text-red-800">Why Your Resume Could Be Rejected</h3>
        </div>
        <ChevronRight size={16} className={clsx('text-red-400 transition-transform', expanded && 'rotate-90')} />
      </button>

      <ul className="mt-4 space-y-2.5">
        {visible.map((r, i) => (
          <li key={i} className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-red-200 text-red-700 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
              {i + 1}
            </span>
            <p className="text-sm text-red-700 leading-relaxed">{r}</p>
          </li>
        ))}
      </ul>

      {reasons.length > 2 && (
        <button
          onClick={() => setExpanded(e => !e)}
          className="mt-3 text-xs text-red-500 hover:text-red-700 font-medium"
        >
          {expanded ? 'Show less ↑' : `+${reasons.length - 2} more reasons ↓`}
        </button>
      )}
    </div>
  );
};

// ── Quick doc generator (inline, from analysis page) ─────────────────────────
const QuickDocGenerator = ({ resumeId }) => {
  const [loading, setLoading] = useState(null); // 'cover' | 'linkedin' | null
  const [results, setResults] = useState({});

  const generate = async (type) => {
    setLoading(type);
    try {
      let res;
      if (type === 'cover') {
        res = await documentApi.generateCoverLetter({ resumeId, tone: 'professional' });
        setResults(r => ({ ...r, cover: res.data.data.document.content }));
        toast.success('Cover letter ready!');
      } else {
        res = await documentApi.generateLinkedIn({ resumeId });
        setResults(r => ({ ...r, linkedin: res.data.data.document.content }));
        toast.success('LinkedIn summary ready!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Generation failed');
    } finally {
      setLoading(null);
    }
  };

  const copy = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles size={18} className="text-purple-500" />
        <h3 className="font-semibold text-gray-900">Generate Documents</h3>
      </div>
      <div className="flex gap-3 flex-wrap">
        <button
          onClick={() => generate('cover')}
          disabled={!!loading}
          className="btn-secondary text-sm flex items-center gap-2"
        >
          <FileText size={14} />
          {loading === 'cover' ? 'Generating...' : 'Cover Letter'}
        </button>
        <button
          onClick={() => generate('linkedin')}
          disabled={!!loading}
          className="btn-secondary text-sm flex items-center gap-2"
        >
          <Linkedin size={14} />
          {loading === 'linkedin' ? 'Generating...' : 'LinkedIn Summary'}
        </button>
        <Link to="/documents" className="text-xs text-brand-600 hover:underline self-center ml-auto">
          View all documents →
        </Link>
      </div>

      {results.cover && (
        <div className="mt-4 bg-gray-50 rounded-xl p-4">
          <div className="flex justify-between items-center mb-2">
            <p className="text-xs font-semibold text-gray-600">Cover Letter Preview</p>
            <button onClick={() => copy(results.cover)} className="text-xs text-brand-600 hover:underline">Copy</button>
          </div>
          <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-wrap line-clamp-6">{results.cover}</p>
        </div>
      )}

      {results.linkedin && (
        <div className="mt-4 bg-gray-50 rounded-xl p-4">
          <div className="flex justify-between items-center mb-2">
            <p className="text-xs font-semibold text-gray-600">LinkedIn Summary Preview</p>
            <button onClick={() => copy(results.linkedin)} className="text-xs text-brand-600 hover:underline">Copy</button>
          </div>
          <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-wrap line-clamp-6">{results.linkedin}</p>
        </div>
      )}
    </div>
  );
};

// ── Main component ────────────────────────────────────────────────────────────
export default function AnalysisPage() {
  const { resumeId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [polling, setPolling] = useState(false);
  const [reanalysing, setReanalysing] = useState(false);
  const [showAllMatches, setShowAllMatches] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // overview | suggestions | roadmap | matches

  const fetchAnalysis = useCallback(async () => {
    try {
      const res = await resumeApi.getAnalysis(resumeId);
      const { resume, roadmap, matches } = res.data.data;
      setData({ resume, roadmap, matches });
      const busy = resume.analysisStatus === 'processing' || resume.analysisStatus === 'pending';
      setPolling(busy);
    } catch {}
  }, [resumeId]);

  useEffect(() => {
    fetchAnalysis().finally(() => setLoading(false));
  }, [fetchAnalysis]);

  useEffect(() => {
    if (!polling) return;
    const id = setInterval(fetchAnalysis, 5000);
    return () => clearInterval(id);
  }, [polling, fetchAnalysis]);

  const handleReanalyse = async () => {
    setReanalysing(true);
    try {
      await resumeApi.reanalyse(resumeId);
      toast.success('Re-analysis started');
      setPolling(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to re-analyse');
    } finally {
      setReanalysing(false);
    }
  };

  const handleSaveJob = async (jobId) => {
    try {
      await applicationApi.add({ jobId, status: 'saved' });
      toast.success('Saved to Application Tracker!');
    } catch (err) {
      toast.error(err.response?.data?.message?.includes('already') ? 'Already saved' : 'Failed');
    }
  };

  // ── Loading / pending states ────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3">
        <div className="animate-spin w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full" />
        <p>Loading analysis...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-xl mx-auto text-center py-24">
        <AlertTriangle size={40} className="text-red-400 mx-auto mb-3" />
        <p className="text-gray-600">Analysis not found.</p>
        <Link to="/dashboard" className="btn-primary mt-4 inline-block">Back to Dashboard</Link>
      </div>
    );
  }

  const { resume, roadmap, matches } = data;
  const busy = resume.analysisStatus === 'processing' || resume.analysisStatus === 'pending';

  if (busy) {
    return (
      <div className="max-w-2xl mx-auto text-center py-24">
        <div className="animate-spin w-14 h-14 border-4 border-brand-500 border-t-transparent rounded-full mx-auto mb-5" />
        <h2 className="text-xl font-semibold text-gray-800">Analysing your resume…</h2>
        <p className="text-gray-400 mt-2 text-sm">
          The AI is scoring your resume, mapping skill gaps, and finding matching jobs.
          <br />This takes 30–60 seconds.
        </p>
        <div className="mt-6 flex justify-center gap-6 text-sm text-gray-400">
          {['Extracting text', 'ATS scoring', 'Gap mapping', 'Job matching'].map((step, i) => (
            <span key={step} className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-brand-400 animate-pulse" style={{ animationDelay: `${i * 0.3}s` }} />
              {step}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (resume.analysisStatus === 'failed') {
    return (
      <div className="max-w-xl mx-auto text-center py-24">
        <AlertTriangle size={40} className="text-red-400 mx-auto mb-3" />
        <h2 className="text-xl font-semibold text-gray-700">Analysis failed</h2>
        <p className="text-sm text-gray-400 mt-2 mb-6">{resume.analysisError || 'Unknown error'}</p>
        <button onClick={handleReanalyse} disabled={reanalysing} className="btn-primary">
          {reanalysing ? 'Starting...' : 'Try Again'}
        </button>
      </div>
    );
  }

  const criticalCount = resume.suggestions?.filter(s => s.severity === 'critical').length ?? 0;
  const displayedMatches = showAllMatches ? matches : matches?.slice(0, 6);

  const TABS = [
    { id: 'overview',    label: 'Overview' },
    { id: 'suggestions', label: `Improvements${criticalCount > 0 ? ` (${criticalCount} critical)` : ''}` },
    { id: 'roadmap',     label: 'Roadmap' },
    { id: 'matches',     label: `Matches (${matches?.length ?? 0})` },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-gray-700">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Analysis Results</h1>
            <p className="text-sm text-gray-500">
              {resume.originalName} · Target: <strong>{resume.targetRole}</strong>
            </p>
          </div>
        </div>
        <button
          onClick={handleReanalyse}
          disabled={reanalysing}
          className="btn-secondary text-sm flex items-center gap-2"
        >
          <RefreshCw size={14} className={reanalysing ? 'animate-spin' : ''} />
          Re-analyse
        </button>
      </div>

      {/* Score hero */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="card flex items-center justify-center py-8">
          <ScoreGauge score={resume.atsScore ?? 0} size={200} />
        </div>
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-5">Score Breakdown</h3>
          <ScoreBreakdown breakdown={resume.scoreBreakdown} />
        </div>
      </div>

      {/* Rejection panel */}
      <RejectionPanel reasons={resume.rejectionReasons} />

      {/* Skills */}
      {resume.skills?.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-3">Detected Skills</h3>
          <div className="flex flex-wrap gap-2">
            {resume.skills.map(s => (
              <span key={s} className="badge bg-brand-50 text-brand-700">{s}</span>
            ))}
          </div>
        </div>
      )}

      {/* Quick doc generator */}
      <QuickDocGenerator resumeId={resumeId} />

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex gap-1 overflow-x-auto">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={clsx(
                'px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors',
                activeTab === t.id
                  ? 'border-brand-600 text-brand-700'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {/* Roadmap mini preview */}
          {roadmap?.items?.length > 0 && (
            <div className="card">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-900">Top Skill Gaps</h3>
                <button onClick={() => setActiveTab('roadmap')} className="text-xs text-brand-600 hover:underline">
                  Full roadmap →
                </button>
              </div>
              <div className="space-y-2">
                {roadmap.items.filter(i => !i.completed).slice(0, 3).map(item => (
                  <div key={item._id} className="flex items-center gap-3 text-sm">
                    <span className={clsx('badge', {
                      'bg-red-100 text-red-700': item.priority === 'high',
                      'bg-yellow-100 text-yellow-700': item.priority === 'medium',
                      'bg-green-100 text-green-700': item.priority === 'low',
                    })}>
                      {item.priority}
                    </span>
                    <span className="font-medium text-gray-800">{item.skill}</span>
                    {item.resources?.[0] && (
                      <a
                        href={item.resources[0].url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-brand-600 hover:underline ml-auto"
                      >
                        {item.resources[0].name} →
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Matches mini preview */}
          {matches?.length > 0 && (
            <div className="card">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-900">Top Job Matches</h3>
                <button onClick={() => setActiveTab('matches')} className="text-xs text-brand-600 hover:underline">
                  All {matches.length} →
                </button>
              </div>
              <div className="space-y-2">
                {matches.slice(0, 3).map(m => (
                  <div key={m._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{m.job?.title}</p>
                      <p className="text-xs text-gray-400">{m.job?.company}</p>
                    </div>
                    <span className={clsx(
                      'text-xl font-bold',
                      m.score >= 70 ? 'text-green-600' : m.score >= 50 ? 'text-yellow-600' : 'text-red-500'
                    )}>
                      {m.score}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'suggestions' && (
        <div className="space-y-3">
          {!resume.suggestions?.length ? (
            <p className="text-center text-gray-400 py-8">No suggestions — your resume looks great!</p>
          ) : (
            <>
              <div className="flex gap-3 text-xs text-gray-500 flex-wrap">
                {['critical', 'major', 'minor'].map(sev => {
                  const n = resume.suggestions.filter(s => s.severity === sev).length;
                  return n > 0 ? (
                    <span key={sev} className={clsx('badge', severityStyle[sev].badge)}>
                      {n} {sev}
                    </span>
                  ) : null;
                })}
              </div>
              {resume.suggestions.map((s, i) => (
                <SuggestionCard key={i} item={s} />
              ))}
            </>
          )}
        </div>
      )}

      {activeTab === 'roadmap' && (
        <RoadmapCard
          roadmap={roadmap}
          resumeId={resumeId}
          onUpdate={fetchAnalysis}
        />
      )}

      {activeTab === 'matches' && (
        <div className="space-y-3">
          {!matches?.length ? (
            <p className="text-center text-gray-400 py-8">No matches found yet.</p>
          ) : (
            <>
              {displayedMatches.map(m => (
                <MatchScoreBar
                  key={m._id}
                  match={m}
                  onSave={handleSaveJob}
                />
              ))}
              {matches.length > 6 && (
                <button
                  onClick={() => setShowAllMatches(v => !v)}
                  className="btn-secondary w-full text-sm"
                >
                  {showAllMatches ? 'Show fewer ↑' : `Show all ${matches.length} matches ↓`}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
