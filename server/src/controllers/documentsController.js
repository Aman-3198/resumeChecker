const CoverLetter = require('../models/CoverLetter');
const Resume = require('../models/Resume');
const Job = require('../models/Job');
const { generateCoverLetter, generateLinkedInSummary } = require('../agents/documentsAgent');
const { extractText } = require('../utils/textExtractor');
const { success, error } = require('../utils/apiResponse');
const path = require('path');
const fs = require('fs');
const { USE_LOCAL } = require('../config/storage');

const getResumeText = async (resume) => {
  if (USE_LOCAL) {
    const filePath = path.join(__dirname, '../../uploads', path.basename(resume.s3Key));
    if (!fs.existsSync(filePath)) throw new Error('Resume file not found');
    const buffer = fs.readFileSync(filePath);
    const { text } = await extractText(buffer, resume.mimeType);
    return text;
  }
  throw new Error('S3 text extraction not implemented; re-upload required');
};

exports.generateCoverLetter = async (req, res) => {
  const { resumeId, jobId, tone } = req.body;
  if (!resumeId) return error(res, 'resumeId required', 400);

  const resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
  if (!resume) return error(res, 'Resume not found', 404);

  let job = null;
  if (jobId) {
    job = await Job.findById(jobId);
    if (!job) return error(res, 'Job not found', 404);
  }

  const resumeText = await getResumeText(resume);
  const content = await generateCoverLetter({
    resumeText,
    jobTitle: job?.title || resume.targetRole,
    company: job?.company || 'the company',
    jobDescription: job?.description,
    tone: tone || 'professional',
  });

  const doc = await CoverLetter.create({
    user: req.user._id,
    resume: resumeId,
    job: jobId || undefined,
    type: 'cover_letter',
    content,
    tone: tone || 'professional',
  });

  return success(res, { document: doc }, 'Cover letter generated', 201);
};

exports.generateLinkedIn = async (req, res) => {
  const { resumeId, tone } = req.body;
  if (!resumeId) return error(res, 'resumeId required', 400);

  const resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
  if (!resume) return error(res, 'Resume not found', 404);

  const resumeText = await getResumeText(resume);
  const content = await generateLinkedInSummary({
    resumeText,
    targetRole: resume.targetRole,
    tone: tone || 'professional',
  });

  const doc = await CoverLetter.create({
    user: req.user._id,
    resume: resumeId,
    type: 'linkedin_summary',
    content,
    tone: tone || 'professional',
  });

  return success(res, { document: doc }, 'LinkedIn summary generated', 201);
};

exports.getMyDocuments = async (req, res) => {
  const docs = await CoverLetter.find({ user: req.user._id })
    .populate('job', 'title company')
    .sort('-createdAt');
  return success(res, { documents: docs });
};

exports.getDocumentById = async (req, res) => {
  const doc = await CoverLetter.findOne({ _id: req.params.id, user: req.user._id });
  if (!doc) return error(res, 'Document not found', 404);
  return success(res, { document: doc });
};
