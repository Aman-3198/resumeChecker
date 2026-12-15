const Resume = require('../models/Resume');
const Roadmap = require('../models/Roadmap');
const Match = require('../models/Match');
const Job = require('../models/Job');
const { uploadFile, getFileUrl } = require('../config/storage');
const { extractText } = require('../utils/textExtractor');
const { runAnalyserAgent } = require('../agents/analyserAgent');
const { runGapMapperAgent } = require('../agents/gapMapperAgent');
const { runMatcherAgent } = require('../agents/matcherAgent');
const { success, error } = require('../utils/apiResponse');
const User = require('../models/User');
const { sendMatchAlerts } = require('../services/fcmService');

exports.uploadResume = async (req, res) => {
  if (!req.file) return error(res, 'No file uploaded', 400);

  const { targetRole, jobId } = req.body;
  if (!targetRole?.trim()) return error(res, 'targetRole is required', 400);
  const targetJob = jobId ? await Job.findOne({ _id: jobId, isActive: true }) : null;
  if (jobId && !targetJob) return error(res, 'Selected job listing not found', 404);

  const { buffer, originalname, mimetype, size } = req.file;

  // Upload to S3 / local storage
  const { key } = await uploadFile({
    buffer,
    originalName: originalname,
    mimetype,
    folder: 'resumes',
  });

  // Extract text and hash (we don't persist the full text – PII policy)
  const { text, hash } = await extractText(buffer, mimetype);

  const resume = await Resume.create({
    user: req.user._id,
    originalName: originalname,
    mimeType: mimetype,
    sizeBytes: size,
    s3Key: key,
    textHash: hash,
    targetRole: targetRole.trim(),
    targetJob: targetJob?._id,
    analysisStatus: 'pending',
  });

  // Kick off analysis asynchronously – don't block the HTTP response
  triggerAnalysis(resume._id, text, targetRole.trim(), req.user._id, targetJob).catch((err) =>
    console.error('[uploadResume] Analysis error:', err.message)
  );

  return success(res, { resume }, 'Resume uploaded. Analysis started.', 201);
};

/**
 * Run all three agents (Analyser → Gap Mapper → Matcher) for a resume.
 * Writes results back to MongoDB.
 */
async function triggerAnalysis(resumeId, resumeText, targetRole, userId, targetJob = null) {
  const resume = await Resume.findById(resumeId);
  if (!resume) return;

  try {
    resume.analysisStatus = 'processing';
    await resume.save();

    // 1. Analyser Agent
    const analysis = await runAnalyserAgent({ resumeText, targetRole, jobListing: targetJob });
    resume.atsScore = analysis.atsScore;
    resume.scoreBreakdown = analysis.scoreBreakdown;
    resume.skills = analysis.skills;
    resume.suggestions = analysis.suggestions;
    resume.rejectionReasons = analysis.rejectionReasons;
    resume.analysisStatus = 'done';
    await resume.save();

    // Update user readiness (resume score component)
    await updateReadinessScore(userId);

    // 2. Gap Mapper Agent → save Roadmap
    const gapResult = await runGapMapperAgent({ skills: analysis.skills, targetRole });
    await Roadmap.findOneAndUpdate(
      { user: userId, resume: resumeId },
      {
        user: userId,
        resume: resumeId,
        targetRole,
        items: gapResult.items,
        totalSkillsRequired: gapResult.totalSkillsRequired,
        skillsAlreadyHave: gapResult.skillsAlreadyHave,
        gapClosurePercent: gapResult.gapClosurePercent,
        status: 'done',
      },
      { upsert: true, new: true }
    );

    // 3. Matcher Agent → match against active jobs
    const jobs = await Job.find({ isActive: true }).limit(50);
    const matchPromises = jobs.map(async (job) => {
      try {
        const match = await runMatcherAgent({ skills: analysis.skills, targetRole, job });
        await Match.findOneAndUpdate(
          { user: userId, resume: resumeId, job: job._id },
          {
            user: userId,
            resume: resumeId,
            job: job._id,
            score: match.score,
            reasons: match.reasons,
            matchedSkills: match.matchedSkills,
            missingSkills: match.missingSkills,
          },
          { upsert: true, new: true }
        );
        return match;
      } catch (e) {
        console.warn(`[Matcher] Job ${job._id} failed:`, e.message);
        return null;
      }
    });
    await Promise.allSettled(matchPromises);

    // Send push alerts for high-scoring matches (threshold ≥ 70)
    sendMatchAlerts(userId, resumeId).catch((e) =>
      console.warn('[sendMatchAlerts]', e.message)
    );
  } catch (err) {
    await Resume.findByIdAndUpdate(resumeId, {
      analysisStatus: 'failed',
      analysisError: err.message,
    });
    console.error('[triggerAnalysis] Failed:', err.message);
  }
}

async function updateReadinessScore(userId) {
  const resumes = await Resume.find({ user: userId, analysisStatus: 'done' }).sort('-createdAt').limit(1);
  if (!resumes.length) return;
  const latestScore = resumes[0].atsScore || 0;
  await User.findByIdAndUpdate(userId, { readinessScore: latestScore });
}

exports.getMyResumes = async (req, res) => {
  const resumes = await Resume.find({ user: req.user._id, isActive: true })
    .select('-suggestions')
    .sort('-createdAt');
  return success(res, { resumes });
};

exports.getResumeById = async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
  if (!resume) return error(res, 'Resume not found', 404);

  const url = await getFileUrl(resume.s3Key);
  return success(res, { resume, downloadUrl: url });
};

exports.deleteResume = async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
  if (!resume) return error(res, 'Resume not found', 404);
  resume.isActive = false;
  await resume.save();
  return success(res, null, 'Resume deleted');
};

exports.getAnalysis = async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
  if (!resume) return error(res, 'Resume not found', 404);

  const roadmap = await Roadmap.findOne({ user: req.user._id, resume: resume._id });
  const matches = await Match.find({ user: req.user._id, resume: resume._id })
    .populate('job')
    .sort('-score')
    .limit(20);

  return success(res, { resume, roadmap, matches });
};

exports.retriggerAnalysis = async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
  if (!resume) return error(res, 'Resume not found', 404);

  // Extract from stored file
  const { getFileUrl: getUrl, USE_LOCAL } = require('../config/storage');
  const fs = require('fs');
  const path = require('path');

  let buffer;
  if (USE_LOCAL) {
    const filePath = path.join(__dirname, '../../uploads', path.basename(resume.s3Key));
    if (!fs.existsSync(filePath)) return error(res, 'File not found on disk', 404);
    buffer = fs.readFileSync(filePath);
  } else {
    return error(res, 'Re-trigger not supported for S3 yet; re-upload the file', 400);
  }

  const { text } = await extractText(buffer, resume.mimeType);
  resume.analysisStatus = 'pending';
  resume.version += 1;
  await resume.save();

  const targetJob = resume.targetJob ? await Job.findById(resume.targetJob) : null;
  triggerAnalysis(resume._id, text, resume.targetRole, req.user._id, targetJob).catch((e) =>
    console.error('[retrigger]', e.message)
  );

  return success(res, { resume }, 'Re-analysis triggered');
};
