const Job = require('../models/Job');
const { success, error } = require('../utils/apiResponse');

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
