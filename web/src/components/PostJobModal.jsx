import React, { useState } from 'react';
import { jobApi } from '../services/api';
import toast from 'react-hot-toast';
import { X, Plus, Trash2 } from 'lucide-react';

const FIELD = (label, key, placeholder, type = 'text') => ({ label, key, placeholder, type });

const TEXT_FIELDS = [
  FIELD('Job Title *', 'title', 'e.g. Frontend Developer Intern'),
  FIELD('Company *', 'company', 'e.g. Zomato'),
  FIELD('Location', 'location', 'e.g. Bengaluru / Remote'),
  FIELD('Application URL', 'applicationUrl', 'https://...'),
];

const DEFAULTS = {
  title: '', company: '', location: '', applicationUrl: '',
  type: 'internship', experienceLevel: 'fresher', description: '',
  requiredSkills: [], niceToHaveSkills: [],
};

export default function PostJobModal({ onClose, onCreated }) {
  const [form, setForm] = useState(DEFAULTS);
  const [skillInput, setSkillInput] = useState('');
  const [niceInput, setNiceInput] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  const addSkill = (key, inputVal, setter) => {
    const s = inputVal.trim();
    if (!s) return;
    setForm(f => ({ ...f, [key]: [...new Set([...f[key], s])] }));
    setter('');
  };

  const removeSkill = (key, skill) =>
    setForm(f => ({ ...f, [key]: f[key].filter(s => s !== skill) }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.company.trim()) return toast.error('Title and company are required');
    setLoading(true);
    try {
      const res = await jobApi.create(form);
      toast.success(`"${res.data.data.job.title}" posted!`);
      onCreated(res.data.data.job);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create job');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="text-lg font-bold text-gray-900">Post a New Job</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
              <X size={20} />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            {/* Text fields */}
            <div className="grid sm:grid-cols-2 gap-4">
              {TEXT_FIELDS.map(({ label, key, placeholder }) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                  <input
                    className="input"
                    placeholder={placeholder}
                    value={form[key]}
                    onChange={set(key)}
                  />
                </div>
              ))}
            </div>

            {/* Type + level */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select className="input" value={form.type} onChange={set('type')}>
                  <option value="internship">Internship</option>
                  <option value="full-time">Full-time</option>
                  <option value="part-time">Part-time</option>
                  <option value="contract">Contract</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Experience Level</label>
                <select className="input" value={form.experienceLevel} onChange={set('experienceLevel')}>
                  <option value="fresher">Fresher</option>
                  <option value="junior">Junior (1–2 yrs)</option>
                  <option value="mid">Mid (2–5 yrs)</option>
                  <option value="senior">Senior (5+ yrs)</option>
                </select>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                className="input resize-none h-24 text-sm"
                placeholder="Describe the role, responsibilities..."
                value={form.description}
                onChange={set('description')}
              />
            </div>

            {/* Required Skills */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Required Skills</label>
              <div className="flex gap-2">
                <input
                  className="input flex-1"
                  placeholder="React, Node.js, Python..."
                  value={skillInput}
                  onChange={e => setSkillInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill('requiredSkills', skillInput, setSkillInput))}
                />
                <button
                  type="button"
                  onClick={() => addSkill('requiredSkills', skillInput, setSkillInput)}
                  className="btn-secondary px-3"
                >
                  <Plus size={16} />
                </button>
              </div>
              {form.requiredSkills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {form.requiredSkills.map(s => (
                    <span key={s} className="badge bg-brand-50 text-brand-700 flex items-center gap-1">
                      {s}
                      <button type="button" onClick={() => removeSkill('requiredSkills', s)}>
                        <Trash2 size={10} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Nice-to-have Skills */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nice-to-have Skills</label>
              <div className="flex gap-2">
                <input
                  className="input flex-1"
                  placeholder="Docker, AWS..."
                  value={niceInput}
                  onChange={e => setNiceInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill('niceToHaveSkills', niceInput, setNiceInput))}
                />
                <button
                  type="button"
                  onClick={() => addSkill('niceToHaveSkills', niceInput, setNiceInput)}
                  className="btn-secondary px-3"
                >
                  <Plus size={16} />
                </button>
              </div>
              {form.niceToHaveSkills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {form.niceToHaveSkills.map(s => (
                    <span key={s} className="badge bg-gray-100 text-gray-600 flex items-center gap-1">
                      {s}
                      <button type="button" onClick={() => removeSkill('niceToHaveSkills', s)}>
                        <Trash2 size={10} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </form>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="btn-primary"
            >
              {loading ? 'Posting...' : 'Post Job'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
