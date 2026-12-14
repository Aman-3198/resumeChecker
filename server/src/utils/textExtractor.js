const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const crypto = require('crypto');

/**
 * Extracts plain text from a PDF or DOCX buffer.
 * Returns { text, hash }
 * Hash is SHA-256 of the buffer (for cache invalidation, not PII).
 */
const extractText = async (buffer, mimeType) => {
  let text = '';

  if (mimeType === 'application/pdf') {
    const data = await pdfParse(buffer);
    text = data.text;
  } else if (
    mimeType === 'application/msword' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const result = await mammoth.extractRawText({ buffer });
    text = result.value;
  } else {
    throw Object.assign(new Error('Unsupported file type for text extraction'), { statusCode: 400 });
  }

  const hash = crypto.createHash('sha256').update(buffer).digest('hex');
  return { text: text.trim(), hash };
};

module.exports = { extractText };
