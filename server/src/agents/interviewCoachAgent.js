/**
 * Interview Coach Agent
 * Generates adaptive interview questions and evaluates answers.
 */
const { z } = require('zod');
const { generateContent } = require('../config/gemini');
const { parseJsonSafe } = require('../utils/parseJson');

const QuestionsOutputSchema = z.object({
  questions: z.array(z.string()).min(3).max(10),
});

const AnswerEvalSchema = z.object({
  scores: z.object({
    clarity: z.number().min(0).max(10),
    technicalDepth: z.number().min(0).max(10),
    structure: z.number().min(0).max(10),
    confidence: z.number().min(0).max(10),
  }),
  overallScore: z.number().min(0).max(10),
  feedback: z.string(),
});

const FinalFeedbackSchema = z.object({
  overallScore: z.number().min(0).max(100),
  finalFeedback: z.object({
    strengths: z.array(z.string()),
    areasToImprove: z.array(z.string()),
    overallComment: z.string(),
    recommendedResources: z.array(z.string()),
  }),
});

/**
 * Generate a set of interview questions for a target role.
 */
const generateQuestions = async ({ targetRole, skills, numQuestions = 5 }, retries = 2) => {
  const prompt = `You are a senior interviewer preparing a mock interview for a fresher applying for "${targetRole}".
Student skills: ${skills.join(', ') || 'not specified'}

Generate exactly ${numQuestions} interview questions (mix of behavioural, technical, and situational).
Return ONLY JSON: { "questions": ["Q1", "Q2", ...] }`;

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const raw = await generateContent(prompt);
      const parsed = parseJsonSafe(raw);
      return QuestionsOutputSchema.parse(parsed);
    } catch (err) {
      lastError = err;
      if (attempt < retries) await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw Object.assign(new Error(`generateQuestions failed: ${lastError.message}`), { statusCode: 500 });
};

/**
 * Evaluate a single answer.
 */
const evaluateAnswer = async ({ question, answer, targetRole }, retries = 2) => {
  const prompt = `You are an expert interviewer evaluating a fresher's answer for "${targetRole}".

QUESTION: ${question}
ANSWER: ${answer}

Score each dimension out of 10:
- clarity: how clearly the answer is communicated
- technicalDepth: accuracy and depth of technical content
- structure: logical flow (STAR or similar)
- confidence: assertiveness and conviction in the answer

Return ONLY JSON:
{
  "scores": { "clarity": <0-10>, "technicalDepth": <0-10>, "structure": <0-10>, "confidence": <0-10> },
  "overallScore": <0-10>,
  "feedback": "<2-3 sentence constructive feedback>"
}`;

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const raw = await generateContent(prompt);
      const parsed = parseJsonSafe(raw);
      return AnswerEvalSchema.parse(parsed);
    } catch (err) {
      lastError = err;
      if (attempt < retries) await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw Object.assign(new Error(`evaluateAnswer failed: ${lastError.message}`), { statusCode: 500 });
};

/**
 * Generate final feedback report after all answers.
 */
const generateFinalFeedback = async ({ targetRole, questions, answers }, retries = 2) => {
  const qa = questions
    .map((q, i) => `Q${i + 1}: ${q}\nA${i + 1}: ${answers[i]?.answer || '(no answer)'}`)
    .join('\n\n');

  const prompt = `You are an expert interview coach. Review this complete mock interview for "${targetRole}".

${qa}

Provide a final assessment. Return ONLY JSON:
{
  "overallScore": <0-100>,
  "finalFeedback": {
    "strengths": ["str1", "str2"],
    "areasToImprove": ["area1", "area2"],
    "overallComment": "<3-4 sentence summary>",
    "recommendedResources": ["resource name or URL"]
  }
}`;

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const raw = await generateContent(prompt);
      const parsed = parseJsonSafe(raw);
      return FinalFeedbackSchema.parse(parsed);
    } catch (err) {
      lastError = err;
      if (attempt < retries) await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw Object.assign(new Error(`generateFinalFeedback failed: ${lastError.message}`), { statusCode: 500 });
};

module.exports = { generateQuestions, evaluateAnswer, generateFinalFeedback };
