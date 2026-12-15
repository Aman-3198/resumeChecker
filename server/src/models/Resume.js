const mongoose = require('mongoose');

const suggestionSchema = new mongoose.Schema(
  {
    lineNumber: Number,
    originalText: String,
    problem: String,
    improvedRewrite: String,
    severity: { type: String, enum: ['critical', 'major', 'minor'], default: 'major' },
  },
  { _id: false }
);

const scoreBreakdownSchema = new mongoose.Schema(
  {
    keywords: { score: Number, max: Number, feedback: String },
    formatting: { score: Number, max: Number, feedback: String },
    impact: { score: Number, max: Number, feedback: String },
    structure: { score: Number, max: Number, feedback: String },
    relevance: { score: Number, max: Number, feedback: String },
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String },
    sizeBytes: { type: Number },
    s3Key: { type: String, required: true },
    // PII-safe: we store extracted text only in memory during processing; here we keep a hash
    textHash: { type: String },
    // Analysis results
    targetRole: { type: String },
    targetJob: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
    skills: [{ type: String }],
    atsScore: { type: Number, min: 0, max: 100 },
    scoreBreakdown: scoreBreakdownSchema,
    suggestions: [suggestionSchema],
    rejectionReasons: [{ type: String }],
    analysisStatus: {
      type: String,
      enum: ['pending', 'processing', 'done', 'failed'],
      default: 'pending',
    },
    analysisError: { type: String },
    // Version for cache invalidation
    version: { type: Number, default: 1 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

resumeSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Resume', resumeSchema);
