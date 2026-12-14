const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', required: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    score: { type: Number, min: 0, max: 100, required: true },
    reasons: [{ type: String }],
    missingSkills: [{ type: String }],
    matchedSkills: [{ type: String }],
    notificationSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

matchSchema.index({ user: 1, resume: 1 });
matchSchema.index({ score: -1 });

module.exports = mongoose.model('Match', matchSchema);
