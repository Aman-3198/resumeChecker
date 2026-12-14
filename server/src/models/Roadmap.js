const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    name: String,
    url: String,
    estimatedHours: Number,
    type: { type: String, enum: ['video', 'article', 'course', 'practice', 'documentation', 'book', 'other'], default: 'other' },
  },
  { _id: false }
);

const skillGapItemSchema = new mongoose.Schema(
  {
    skill: { type: String, required: true },
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    currentLevel: { type: String, enum: ['none', 'beginner', 'intermediate'], default: 'none' },
    requiredLevel: { type: String, default: 'proficient' },
    resources: [resourceSchema],
    completed: { type: Boolean, default: false },
    completedAt: Date,
  },
  { _id: true }
);

const roadmapSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', required: true },
    targetRole: { type: String, required: true },
    items: [skillGapItemSchema],
    totalSkillsRequired: { type: Number, default: 0 },
    skillsAlreadyHave: { type: Number, default: 0 },
    gapClosurePercent: { type: Number, default: 0 },
    status: { type: String, enum: ['pending', 'done', 'failed'], default: 'pending' },
  },
  { timestamps: true }
);

roadmapSchema.index({ user: 1, resume: 1 });

module.exports = mongoose.model('Roadmap', roadmapSchema);
