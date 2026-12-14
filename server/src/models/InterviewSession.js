const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema(
  {
    questionIndex: Number,
    question: String,
    answer: String,
    scores: {
      clarity: { type: Number, min: 0, max: 10 },
      technicalDepth: { type: Number, min: 0, max: 10 },
      structure: { type: Number, min: 0, max: 10 },
      confidence: { type: Number, min: 0, max: 10 },
    },
    overallScore: { type: Number, min: 0, max: 10 },
    feedback: String,
    answeredAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const interviewSessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume' },
    targetRole: { type: String, required: true },
    mode: { type: String, enum: ['voice', 'text', 'video'], default: 'text' },
    status: {
      type: String,
      enum: ['active', 'completed', 'abandoned'],
      default: 'active',
    },
    questions: [{ type: String }],
    answers: [answerSchema],
    overallScore: { type: Number, min: 0, max: 100 },
    finalFeedback: {
      strengths: [String],
      areasToImprove: [String],
      overallComment: String,
      recommendedResources: [String],
    },
    completedAt: Date,
  },
  { timestamps: true }
);

interviewSessionSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('InterviewSession', interviewSessionSchema);
