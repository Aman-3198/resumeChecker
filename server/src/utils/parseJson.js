/**
 * Safely parse JSON that may be wrapped in markdown code fences.
 * Gemini sometimes returns ```json ... ```.
 */
const parseJsonSafe = (raw) => {
  if (!raw) throw new Error('Empty response from AI');

  // Strip markdown fences
  let clean = raw.trim();
  if (clean.startsWith('```')) {
    clean = clean.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }

  return JSON.parse(clean);
};

module.exports = { parseJsonSafe };
