/**
 * Analyser Agent
 * Input:  resume text + target role
 * Output: ATS score breakdown, skills list, line-by-line suggestions, rejection reasons
 */
const { z } = require('zod');
const { generateContent } = require('../config/gemini');
const { parseJsonSafe } = require('../utils/parseJson');

const SuggestionSchema = z.object({
  lineNumber: z.number().int().nonnegative(),
  originalText: z.string(),
  problem: z.string(),
  improvedRewrite: z.string(),
  severity: z.enum(['critical', 'major', 'minor']),
});

const AnalysisOutputSchema = z.object({
  atsScore: z.number().min(0).max(100),
  scoreBreakdown: z.object({
    keywords: z.object({ score: z.number(), max: z.literal(25), feedback: z.string() }),
    formatting: z.object({ score: z.number(), max: z.literal(20), feedback: z.string() }),
    impact: z.object({ score: z.number(), max: z.literal(20), feedback: z.string() }),
    structure: z.object({ score: z.number(), max: z.literal(20), feedback: z.string() }),
    relevance: z.object({ score: z.number(), max: z.literal(15), feedback: z.string() }),
  }),
  skills: z.array(z.string()).min(0),
  suggestions: z.array(SuggestionSchema),
  rejectionReasons: z.array(z.string()),
});

const SYSTEM_PROMPT = `You are an expert ATS (Applicant Tracking System) resume analyser.
Analyse the given resume text for the target role and return ONLY valid JSON (no markdown, no extra text).

Score breakdown (must sum to atsScore):
- keywords (max 25): role-specific keywords present/missing
- formatting (max 20): clean structure, no tables/images, ATS-parseable
- impact (max 20): quantified achievements, action verbs
- structure (max 20): clear sections (education, experience, skills, projects)
- relevance (max 15): alignment with the target role

For suggestions, reference the actual text from the resume. Number lines sequentially.
rejectionReasons: top 3-5 plain-English reasons an ATS or recruiter would reject this resume.`;

const runAnalyserAgent = async ({ resumeText, targetRole, jobListing }, retries = 2) => {
  const prompt = `${SYSTEM_PROMPT}

TARGET ROLE: ${targetRole}
${jobListing ? `TARGET JOB LISTING (tailor scoring, feedback, and rewrites to these requirements):\n${JSON.stringify(jobListing)}` : 'No specific listing selected; use general role expectations.'}

RESUME TEXT:
${resumeText}

Return JSON exactly matching this structure:
{
  "atsScore": <number 0-100>,
  "scoreBreakdown": {
    "keywords": { "score": <0-25>, "max": 25, "feedback": "<string>" },
    "formatting": { "score": <0-20>, "max": 20, "feedback": "<string>" },
    "impact": { "score": <0-20>, "max": 20, "feedback": "<string>" },
    "structure": { "score": <0-20>, "max": 20, "feedback": "<string>" },
    "relevance": { "score": <0-15>, "max": 15, "feedback": "<string>" }
  },
  "skills": ["skill1", "skill2"],
  "suggestions": [
    { "lineNumber": 1, "originalText": "...", "problem": "...", "improvedRewrite": "...", "severity": "critical|major|minor" }
  ],
  "rejectionReasons": ["reason1", "reason2"]
}`;

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const raw = await generateContent(prompt);
      const parsed = parseJsonSafe(raw);
      const validated = AnalysisOutputSchema.parse(parsed);
      return validated;
    } catch (err) {
      lastError = err;
      console.warn(`[AnalyserAgent] Attempt ${attempt + 1} failed:`, err.message);
      if (attempt < retries) await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw Object.assign(new Error(`AnalyserAgent failed: ${lastError.message}`), { statusCode: 500 });
};

module.exports = { runAnalyserAgent };
