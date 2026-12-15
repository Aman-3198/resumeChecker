import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { resumeApi, jobApi } from '../services/api';
import toast from 'react-hot-toast';
import { Upload, FileText, X } from 'lucide-react';
import clsx from 'clsx';

const TARGET_ROLES = [
  'Frontend Developer', 'Backend Developer', 'Full Stack Developer',
  'Data Scientist', 'Machine Learning Engineer', 'DevOps Engineer',
  'Android Developer', 'iOS Developer', 'UI/UX Designer',
  'Cloud Engineer', 'Software Engineer', 'Product Manager',
];

export default function UploadResumePage() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [targetRole, setTargetRole] = useState('');
  const [customRole, setCustomRole] = useState('');
  const [uploading, setUploading] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [jobId, setJobId] = useState('');

  React.useEffect(() => {
    jobApi.list({ limit: 100, sort: '-lastSyncedAt' })
      .then((res) => setJobs(res.data.data.jobs || []))
      .catch(() => {});
  }, []);

  const onDrop = useCallback((accepted) => {
    if (accepted.length > 0) setFile(accepted[0]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] },
    maxSize: 5 * 1024 * 1024,
    multiple: false,
    onDropRejected: (files) => {
      const err = files[0]?.errors[0];
      toast.error(err?.code === 'file-too-large' ? 'File too large (max 5MB)' : 'Only PDF and DOCX allowed');
    },
  });

  const handleUpload = async () => {
    const role = targetRole === 'custom' ? customRole : targetRole;
    if (!file) return toast.error('Please select a file');
    if (!role.trim()) return toast.error('Please select or enter a target role');

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('resume', file);
      fd.append('targetRole', role.trim());
      if (jobId) fd.append('jobId', jobId);
      const res = await resumeApi.upload(fd);
      toast.success('Upload successful! Analysis started.');
      navigate(`/analysis/${res.data.data.resume._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Upload Resume</h1>
        <p className="text-gray-500 mt-1">Get an ATS score, skill-gap roadmap, and job matches.</p>
      </div>

      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={clsx(
          'border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors',
          isDragActive ? 'border-brand-500 bg-brand-50' : 'border-gray-300 hover:border-brand-400 hover:bg-gray-50'
        )}
      >
        <input {...getInputProps()} />
        {file ? (
          <div className="flex items-center justify-center gap-3">
            <FileText size={32} className="text-brand-600" />
            <div className="text-left">
              <p className="font-medium text-gray-900">{file.name}</p>
              <p className="text-sm text-gray-400">{(file.size / 1024).toFixed(0)} KB</p>
            </div>
            <button onClick={(e) => { e.stopPropagation(); setFile(null); }} className="ml-auto text-gray-400 hover:text-red-500">
              <X size={18} />
            </button>
          </div>
        ) : (
          <>
            <Upload size={40} className="text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600 font-medium">{isDragActive ? 'Drop it here!' : 'Drag & drop your resume'}</p>
            <p className="text-sm text-gray-400 mt-1">or click to browse · PDF or DOCX · max 5MB</p>
          </>
        )}
      </div>

      {/* Target role */}
      <div className="card">
        <label className="block text-sm font-semibold text-gray-700 mb-3">Target Role</label>
        <select className="input mb-3" value={targetRole} onChange={(e) => setTargetRole(e.target.value)}>
          <option value="">Select a role...</option>
          {TARGET_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          <option value="custom">Other (type below)</option>
        </select>
        {targetRole === 'custom' && (
          <input
            className="input"
            placeholder="e.g. Blockchain Developer"
            value={customRole}
            onChange={(e) => setCustomRole(e.target.value)}
          />
        )}
      </div>

      <div className="card">
        <label className="block text-sm font-semibold text-gray-700 mb-2">Tailor analysis to a job listing (optional)</label>
        <select className="input" value={jobId} onChange={(e) => setJobId(e.target.value)}>
          <option value="">General role criteria</option>
          {jobs.map((job) => <option key={job._id} value={job._id}>{job.title} · {job.company}{job.source === 'linkedin' ? ' (LinkedIn)' : ''}</option>)}
        </select>
        <p className="text-xs text-gray-400 mt-2">ATS feedback and line-by-line rewrites will use this listing’s requirements.</p>
      </div>

      <button
        onClick={handleUpload}
        disabled={uploading || !file || (!targetRole || (targetRole === 'custom' && !customRole.trim()))}
        className="btn-primary w-full py-3 text-base"
      >
        {uploading ? 'Uploading & analysing...' : 'Analyse My Resume'}
      </button>

      <p className="text-xs text-center text-gray-400">
        Your resume is processed securely. Full text is never stored permanently.
      </p>
    </div>
  );
}
