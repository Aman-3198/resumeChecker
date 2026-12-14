const Application = require('../models/Application');
const { success, error } = require('../utils/apiResponse');

exports.getKanban = async (req, res) => {
  const apps = await Application.find({ user: req.user._id })
    .populate('job', 'title company location type')
    .sort('sortOrder');

  const columns = {
    saved: [],
    applied: [],
    interview: [],
    offer: [],
    rejected: [],
  };
  for (const app of apps) {
    columns[app.status].push(app);
  }

  return success(res, { columns });
};

exports.addApplication = async (req, res) => {
  const { jobId, resumeId, status = 'saved' } = req.body;
  if (!jobId) return error(res, 'jobId required', 400);

  const app = await Application.create({
    user: req.user._id,
    job: jobId,
    resume: resumeId || undefined,
    status,
  });

  return success(res, { application: app }, 'Application tracked', 201);
};

exports.updateStatus = async (req, res) => {
  const { status, notes, sortOrder } = req.body;
  const app = await Application.findOne({ _id: req.params.id, user: req.user._id });
  if (!app) return error(res, 'Application not found', 404);

  if (status) {
    app.status = status;
    if (status === 'applied') app.appliedAt = app.appliedAt || new Date();
    if (status === 'interview') app.interviewDate = app.interviewDate || new Date();
    if (status === 'offer') app.offerDate = new Date();
    if (status === 'rejected') app.rejectedAt = new Date();
  }
  if (notes !== undefined) app.notes = notes;
  if (sortOrder !== undefined) app.sortOrder = sortOrder;

  await app.save();
  return success(res, { application: app }, 'Application updated');
};

exports.deleteApplication = async (req, res) => {
  const app = await Application.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!app) return error(res, 'Application not found', 404);
  return success(res, null, 'Application removed');
};
