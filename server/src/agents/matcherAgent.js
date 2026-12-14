/**
 * Matcher Agent
 * Input:  student skills + target role + job listing
 * Output: match score (0-100) + reasons + matched/missing skills
 */
const { z } = require('zod');
const { generateContent } = require('../config/gemini');
const { parseJsonSafe } = require('../utils/parseJson');

const MatchOutputSchema = z.object({
  score: z.number().min(0).max(100),
  reasons: z.array(z.string()).min(1),
  matchedSkills: z.array(z.string()),
  missingSkills: z.array(z.string()),
});

const SYSTEM_PROMPT = `You are a technical recruiter evaluating candidate-job fit.
Given a student's skills and a job listing, return a match score from 0-100 with justification.
Return ONLY valid JSON.`;

const runMatcherAgent = async ({ skills, targetRole, job }, retries = 2) => {
  const prompt = `${SYSTEM_PROMPT}

STUDENT SKILLS: ${skills.join(', ') || 'none listed'}
TARGET ROLE: ${targetRole}

JOB TITLE: ${job.title}
COMPANY: ${job.company}
REQUIRED SKILLS: ${(job.requiredSkills || []).join(', ')}
JOB DESCRIPTION: ${(job.description || '').slice(0, 500)}

Return JSON:
{
  "score": <0-100>,
  "reasons": ["reason1", "reason2"],
  "matchedSkills": ["skill1"],
  "missingSkills": ["skill2"]
}`;

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const raw = await generateContent(prompt);
      const parsed = parseJsonSafe(raw);
      const validated = MatchOutputSchema.parse(parsed);
      return validated;
    } catch (err) {
      lastError = err;
      console.warn(`[MatcherAgent] Attempt ${attempt + 1} failed:`, err.message);
      if (attempt < retries) await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw Object.assign(new Error(`MatcherAgent failed: ${lastError.message}`), { statusCode: 500 });
};

module.exports = { runMatcherAgent };
