/**
 * Sanitises req.body by stripping HTML tags and trimming string values.
 * Applied globally before route handlers — prevents stored XSS in text fields.
 */

const stripTags = (str) =>
  typeof str === 'string'
    // First remove script/style blocks with their content
    ? str
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
        // Then strip remaining tags
        .replace(/<[^>]*>/g, '')
        .trim()
    : str;

const sanitiseValue = (val) => {
  if (typeof val === 'string') return stripTags(val);
  if (Array.isArray(val)) return val.map(sanitiseValue);
  if (val !== null && typeof val === 'object') return sanitiseObject(val);
  return val;
};

const sanitiseObject = (obj) => {
  const result = {};
  for (const [k, v] of Object.entries(obj)) {
    result[k] = sanitiseValue(v);
  }
  return result;
};

const sanitise = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitiseObject(req.body);
  }
  next();
};

module.exports = sanitise;
