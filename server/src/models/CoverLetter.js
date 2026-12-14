const mongoose = require('mongoose');

const coverLetterSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', required: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
    type: { type: String, enum: ['cover_letter', 'linkedin_summary'], required: true },
    content: { type: String, required: true },
    tone: { type: String, enum: ['professional', 'enthusiastic', 'concise'], default: 'professional' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CoverLetter', coverLetterSchema);
