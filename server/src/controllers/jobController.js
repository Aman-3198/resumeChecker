const Job = require('../models/Job');
const { success, error } = require('../utils/apiResponse');

// Receives normalized listings from an authorized LinkedIn partner/API connector.
exports.syncLinkedInJobs = async (req, res) => {
  const configuredToken = process.env.LINKEDIN_SYNC_TOKEN;
  if (!configuredToken) return error(res, 'LinkedIn sync is not configured', 503);
  if (req.get('x-linkedin-sync-token') !== configuredToken) return error(res, 'Unauthorized sync source', 401);
  const listings = req.body?.jobs;
  if (!Array.isArray(listings) || listings.length > 100) return error(res, 'jobs must be an array of up to 100 listings', 400);

  const now = new Date();
  const syncedIds = [];
  for (const listing of listings) {
    if (!listing?.id || !listing?.title || !listing?.company || !listing?.url) {
      return error(res, 'Each listing requires id, title, company, and url', 400);
    }
    let applicationUrl;
    try { applicationUrl = new URL(listing.url); } catch (_) { return error(res, 'Listing URL must be valid', 400); }
    if (!['http:', 'https:'].includes(applicationUrl.protocol)) return error(res, 'Listing URL must use HTTP(S)', 400);
    const skills = Array.isArray(listing.requiredSkills) ? listing.requiredSkills.slice(0, 30).map(String) : [];
    const set = {
      title: String(listing.title).slice(0, 200),
      company: String(listing.company).slice(0, 200),
      location: String(listing.location || '').slice(0, 200),
      description: String(listing.description || '').slice(0, 5000),
      requirements: Array.isArray(listing.requirements) ? listing.requirements.slice(0, 20).map(String) : [],
      requiredSkills: skills,
      niceToHaveSkills: Array.isArray(listing.niceToHaveSkills) ? listing.niceToHaveSkills.slice(0, 20).map(String) : [],
      applicationUrl: applicationUrl.href,
      sourceUrl: applicationUrl.href,
      source: 'linkedin',
      sourceJobId: String(listing.id).slice(0, 200),
      sourcePostedAt: listing.postedAt ? new Date(listing.postedAt) : undefined,
      lastSyncedAt: now,
      type: ['internship', 'full-time', 'part-time', 'contract'].includes(listing.type) ? listing.type : 'full-time',
      experienceLevel: ['fresher', 'junior', 'mid', 'senior'].includes(listing.experienceLevel) ? listing.experienceLevel : 'fresher',
      isActive: true,
    };
    await Job.updateOne(
      { source: 'linkedin', sourceJobId: set.sourceJobId },
      { $set: set, $setOnInsert: { createdAt: now } },
      { upsert: true, runValidators: true }
    );
    syncedIds.push(set.sourceJobId);
  }
  if (req.body.completeSnapshot === true) {
    await Job.updateMany({ source: 'linkedin', isActive: true, lastSyncedAt: { $lt: now } }, { $set: { isActive: false } });
  }
  return success(res, { synced: syncedIds.length, sourceJobIds: syncedIds }, 'LinkedIn listings synced');
};

exports.getJobs = async (req, res) => {
  const {
    q, type, location, skills, page = 1, limit = 20, sort = '-createdAt',
  } = req.query;

  const filter = { isActive: true };
  if (type) filter.type = type;
  if (location) filter.location = new RegExp(location, 'i');
  if (q) filter.$text = { $search: q };
  if (skills) {
    const skillArray = skills.split(',').map((s) => s.trim());
    filter.requiredSkills = { $in: skillArray };
  }

  const skip = (Number(page) - 1) * Number(limit);
  const [jobs, total] = await Promise.all([
    Job.find(filter).sort(sort).skip(skip).limit(Number(limit)).populate('postedBy', 'name'),
    Job.countDocuments(filter),
  ]);

  return success(res, {
    jobs,
    pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / Number(limit)) },
  });
};

exports.getJobById = async (req, res) => {
  const job = await Job.findById(req.params.id).populate('postedBy', 'name');
  if (!job || !job.isActive) return error(res, 'Job not found', 404);
  return success(res, { job });
};

exports.createJob = async (req, res) => {
  const job = await Job.create({ ...req.body, postedBy: req.user._id });
  return success(res, { job }, 'Job created', 201);
};

exports.updateJob = async (req, res) => {
  const job = await Job.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!job) return error(res, 'Job not found', 404);
  return success(res, { job }, 'Job updated');
};

exports.deleteJob = async (req, res) => {
  const job = await Job.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!job) return error(res, 'Job not found', 404);
  return success(res, null, 'Job deleted');
};
