const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    location: { type: String, trim: true },
    type: { type: String, enum: ['internship', 'full-time', 'part-time', 'contract'], default: 'internship' },
    description: { type: String },
    requirements: [{ type: String }],
    requiredSkills: [{ type: String }],
    niceToHaveSkills: [{ type: String }],
    salaryRange: {
      min: Number,
      max: Number,
      currency: { type: String, default: 'INR' },
    },
    applicationUrl: { type: String },
    source: { type: String, enum: ['manual', 'linkedin'], default: 'manual' },
    sourceJobId: { type: String, trim: true },
    sourceUrl: { type: String, trim: true },
    sourcePostedAt: { type: Date },
    lastSyncedAt: { type: Date },
    deadline: { type: Date },
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch' },
    isActive: { type: Boolean, default: true },
    tags: [{ type: String }],
    experienceLevel: {
      type: String,
      enum: ['fresher', 'junior', 'mid', 'senior'],
      default: 'fresher',
    },
  },
  { timestamps: true }
);

jobSchema.index({ title: 'text', company: 'text', requiredSkills: 'text' });
jobSchema.index({ isActive: 1, type: 1, createdAt: -1 });
jobSchema.index({ source: 1, sourceJobId: 1 }, { unique: true, partialFilterExpression: { sourceJobId: { $type: 'string' } } });

module.exports = mongoose.model('Job', jobSchema);
