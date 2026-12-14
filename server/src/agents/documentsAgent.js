/**
 * Documents Agent
 * Generates tailored cover letters and LinkedIn summaries.
 */
const { generateContent } = require('../config/gemini');

/**
 * Generate a cover letter for a given resume + job.
 */
const generateCoverLetter = async ({ resumeText, jobTitle, company, jobDescription, tone = 'professional' }, retries = 2) => {
  const prompt = `You are a professional career writer. Write a compelling cover letter.

TONE: ${tone}
APPLICANT RESUME SUMMARY: ${resumeText.slice(0, 1500)}
JOB TITLE: ${jobTitle}
COMPANY: ${company}
JOB DESCRIPTION: ${(jobDescription || '').slice(0, 500)}

Write a 3-paragraph cover letter (opening, body with 2-3 specific achievements mapped to the job, closing with call to action).
Return ONLY the cover letter text, no extra commentary.`;

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const text = await generateContent(prompt);
      return text.trim();
    } catch (err) {
      lastError = err;
      if (attempt < retries) await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw Object.assign(new Error(`generateCoverLetter failed: ${lastError.message}`), { statusCode: 500 });
};

/**
 * Generate a LinkedIn summary.
 */
const generateLinkedInSummary = async ({ resumeText, targetRole, tone = 'professional' }, retries = 2) => {
  const prompt = `You are a LinkedIn branding expert. Write a punchy LinkedIn "About" section summary.

TONE: ${tone}
TARGET ROLE: ${targetRole}
RESUME SUMMARY: ${resumeText.slice(0, 1500)}

Write 3-4 short paragraphs (hook, value proposition, top skills/achievements, call to action).
Keep it under 2000 characters. Return ONLY the summary text.`;

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const text = await generateContent(prompt);
      return text.trim();
    } catch (err) {
      lastError = err;
      if (attempt < retries) await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw Object.assign(new Error(`generateLinkedInSummary failed: ${lastError.message}`), { statusCode: 500 });
};

module.exports = { generateCoverLetter, generateLinkedInSummary };
