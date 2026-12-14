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

module.exports = mongoose.model('Job', jobSchema);
