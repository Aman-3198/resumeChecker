const Roadmap = require('../models/Roadmap');
const { success, error } = require('../utils/apiResponse');

exports.getRoadmap = async (req, res) => {
  const roadmap = await Roadmap.findOne({ user: req.user._id, resume: req.params.resumeId });
  if (!roadmap) return error(res, 'Roadmap not found', 404);
  return success(res, { roadmap });
};

exports.toggleSkillComplete = async (req, res) => {
  const { resumeId, skillId } = req.params;
  const roadmap = await Roadmap.findOne({ user: req.user._id, resume: resumeId });
  if (!roadmap) return error(res, 'Roadmap not found', 404);

  const item = roadmap.items.id(skillId);
  if (!item) return error(res, 'Skill item not found', 404);

  item.completed = !item.completed;
  item.completedAt = item.completed ? new Date() : undefined;

  // Recalculate closure percent
  const done = roadmap.items.filter((i) => i.completed).length;
  roadmap.gapClosurePercent =
    roadmap.items.length > 0 ? Math.round((done / roadmap.items.length) * 100) : 0;

  await roadmap.save();
  return success(res, { roadmap }, 'Skill updated');
};
