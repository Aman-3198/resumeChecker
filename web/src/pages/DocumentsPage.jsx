import React, { useState, useEffect } from 'react';
import { resumeApi, documentApi } from '../services/api';
import toast from 'react-hot-toast';
import { FileText, Linkedin, Copy, ChevronDown, ChevronUp } from 'lucide-react';
import clsx from 'clsx';

const DocCard = ({ doc }) => {
  const [expanded, setExpanded] = useState(false);
  const copy = () => { navigator.clipboard.writeText(doc.content); toast.success('Copied!'); };
  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {doc.type === 'cover_letter' ? <FileText size={18} className="text-blue-500" /> : <Linkedin size={18} className="text-blue-700" />}
          <div>
            <p className="font-medium text-sm text-gray-900">{doc.type === 'cover_letter' ? 'Cover Letter' : 'LinkedIn Summary'}</p>
            {doc.job && <p className="text-xs text-gray-400">{doc.job.title} at {doc.job.company}</p>}
            <p className="text-xs text-gray-400">{new Date(doc.createdAt).toLocaleDateString()} · {doc.tone}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={copy} className="btn-secondary text-xs flex items-center gap-1"><Copy size={12} />Copy</button>
          <button onClick={() => setExpanded(!expanded)} className="btn-secondary text-xs">
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>
      {expanded && (
        <div className="mt-3 p-3 bg-gray-50 rounded-lg text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
          {doc.content}
        </div>
      )}
    </div>
  );
};

export default function DocumentsPage() {
  const [resumes, setResumes] = useState([]);
  const [docs, setDocs] = useState([]);
  const [form, setForm] = useState({ resumeId: '', type: 'cover_letter', tone: 'professional' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    resumeApi.list().then(r => setResumes(r.data.data.resumes || []));
    documentApi.list().then(r => setDocs(r.data.data.documents || []));
  }, []);

  const generate = async () => {
    if (!form.resumeId) return toast.error('Select a resume first');
    setLoading(true);
    try {
      if (form.type === 'cover_letter') {
        await documentApi.generateCoverLetter({ resumeId: form.resumeId, tone: form.tone });
      } else {
        await documentApi.generateLinkedIn({ resumeId: form.resumeId, tone: form.tone });
      }
      toast.success('Document generated!');
      const r = await documentApi.list();
      setDocs(r.data.data.documents || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Generation failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Documents</h1>
        <p className="text-gray-500 mt-1">AI-generated cover letters and LinkedIn summaries tailored to your resume.</p>
      </div>

      <div className="card space-y-4">
        <h3 className="font-semibold text-gray-900">Generate New Document</h3>
        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-sm text-gray-700 mb-1">Resume</label>
            <select className="input" value={form.resumeId} onChange={e => setForm({ ...form, resumeId: e.target.value })}>
              <option value="">Select resume...</option>
              {resumes.filter(r => r.analysisStatus === 'done').map(r => (
                <option key={r._id} value={r._id}>{r.originalName} · {r.targetRole}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">Type</label>
            <select className="input" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
              <option value="cover_letter">Cover Letter</option>
              <option value="linkedin_summary">LinkedIn Summary</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">Tone</label>
            <select className="input" value={form.tone} onChange={e => setForm({ ...form, tone: e.target.value })}>
              <option value="professional">Professional</option>
              <option value="enthusiastic">Enthusiastic</option>
              <option value="concise">Concise</option>
            </select>
          </div>
        </div>
        <button onClick={generate} disabled={loading} className="btn-primary">
          {loading ? 'Generating...' : 'Generate'}
        </button>
      </div>

      {docs.length > 0 ? (
        <div className="space-y-4">
          <h3 className="font-semibold text-gray-700">Your Documents ({docs.length})</h3>
          {docs.map(doc => <DocCard key={doc._id} doc={doc} />)}
        </div>
      ) : (
        <div className="text-center py-10 text-gray-400">No documents yet. Generate one above.</div>
      )}
    </div>
  );
}
