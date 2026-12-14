/**
 * Gap Mapper Agent
 * Input:  extracted skills + target role
 * Output: skill-gap roadmap with free resources, priority, and estimated hours
 */
const { z } = require('zod');
const { generateContent } = require('../config/gemini');
const { parseJsonSafe } = require('../utils/parseJson');

const VALID_RESOURCE_TYPES = ['video', 'article', 'course', 'practice', 'other'];

const ResourceSchema = z.object({
  name: z.string(),
  url: z.string().url(),
  estimatedHours: z.number().nonnegative(),
  // Coerce any type Gemini invents (documentation, book, etc.) → 'other'
  type: z.string().transform((v) =>
    VALID_RESOURCE_TYPES.includes(v) ? v : 'other'
  ),
});

const GapItemSchema = z.object({
  skill: z.string(),
  priority: z.enum(['high', 'medium', 'low']),
  currentLevel: z.enum(['none', 'beginner', 'intermediate']),
  requiredLevel: z.string(),
  resources: z.array(ResourceSchema).min(1).max(3),
});

const GapMapperOutputSchema = z.object({
  totalSkillsRequired: z.number().int().nonnegative(),
  skillsAlreadyHave: z.number().int().nonnegative(),
  gapClosurePercent: z.number().min(0).max(100),
  items: z.array(GapItemSchema),
});

const SYSTEM_PROMPT = `You are a career coach and curriculum designer specialising in tech placement.
Given a list of skills a student currently has and their target role, identify the skill gaps and build a learning roadmap.
Return ONLY valid JSON. All resource URLs must be real, free, publicly accessible URLs (Coursera free tier, YouTube, MDN, freeCodeCamp, etc.).`;

const runGapMapperAgent = async ({ skills, targetRole }, retries = 2) => {
  const prompt = `${SYSTEM_PROMPT}

TARGET ROLE: ${targetRole}
CURRENT SKILLS: ${skills.join(', ') || 'none listed'}

Return JSON exactly matching this structure:
{
  "totalSkillsRequired": <number>,
  "skillsAlreadyHave": <number>,
  "gapClosurePercent": <number 0-100>,
  "items": [
    {
      "skill": "React",
      "priority": "high|medium|low",
      "currentLevel": "none|beginner|intermediate",
      "requiredLevel": "proficient",
      "resources": [
        { "name": "React Official Docs", "url": "https://react.dev", "estimatedHours": 10, "type": "course" }
      ]
    }
  ]
}

Order items by priority (high first). Include only genuinely missing or weak skills.`;

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const raw = await generateContent(prompt);
      const parsed = parseJsonSafe(raw);
      const validated = GapMapperOutputSchema.parse(parsed);
      return validated;
    } catch (err) {
      lastError = err;
      console.warn(`[GapMapperAgent] Attempt ${attempt + 1} failed:`, err.message);
      if (attempt < retries) await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw Object.assign(new Error(`GapMapperAgent failed: ${lastError.message}`), { statusCode: 500 });
};

module.exports = { runGapMapperAgent };
