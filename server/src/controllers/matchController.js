const Match = require('../models/Match');
const Resume = require('../models/Resume');
const { success, error } = require('../utils/apiResponse');

exports.getMatchesForResume = async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.resumeId, user: req.user._id });
  if (!resume) return error(res, 'Resume not found', 404);

  const { minScore = 0, page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const [matches, total] = await Promise.all([
    Match.find({ user: req.user._id, resume: resume._id, score: { $gte: Number(minScore) } })
      .populate('job')
      .sort('-score')
      .skip(skip)
      .limit(Number(limit)),
    Match.countDocuments({ user: req.user._id, resume: resume._id, score: { $gte: Number(minScore) } }),
  ]);

  return success(res, {
    matches,
    pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / Number(limit)) },
  });
};
