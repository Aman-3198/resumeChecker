/**
 * Gemini AI client with round-robin key rotation across 3 API keys.
 * Each agent call pulls the next key in the cycle to distribute quota.
 */
const { GoogleGenerativeAI } = require('@google/generative-ai');

const keys = [
  process.env.GEMINI_API_KEY_1,
  process.env.GEMINI_API_KEY_2,
  process.env.GEMINI_API_KEY_3,
].filter(Boolean);

if (keys.length === 0) {
  console.warn('[Gemini] No API keys configured. AI features will be unavailable.');
}

let currentKeyIndex = 0;

/**
 * Returns a GoogleGenerativeAI model instance using the next key in rotation.
 */
const getGeminiModel = (modelName) => {
  if (keys.length === 0) throw new Error('No Gemini API keys configured.');
  const key = keys[currentKeyIndex % keys.length];
  currentKeyIndex = (currentKeyIndex + 1) % keys.length;
  const genAI = new GoogleGenerativeAI(key);
  return genAI.getGenerativeModel({ model: modelName || process.env.GEMINI_MODEL || 'gemini-1.5-flash' });
};

/**
 * Sends a prompt to Gemini and returns the text response.
 * Retries up to `retries` times on failure before throwing.
 */
const generateContent = async (prompt, { retries = 2, modelName } = {}) => {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const model = getGeminiModel(modelName);
      const result = await model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        console.warn(`[Gemini] Attempt ${attempt + 1} failed, retrying... (${err.message})`);
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
  }
  throw lastError;
};

module.exports = { getGeminiModel, generateContent };
