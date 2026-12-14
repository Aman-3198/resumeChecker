/**
 * Unit tests for scoring logic and utility functions.
 * These tests run without a live database or API calls.
 */
const { parseJsonSafe } = require('../utils/parseJson');

describe('parseJsonSafe', () => {
  test('parses plain JSON', () => {
    const result = parseJsonSafe('{"atsScore": 75}');
    expect(result.atsScore).toBe(75);
  });

  test('strips markdown json fences', () => {
    const raw = '```json\n{"atsScore": 80}\n```';
    const result = parseJsonSafe(raw);
    expect(result.atsScore).toBe(80);
  });

  test('strips plain markdown fences', () => {
    const raw = '```\n{"score": 90}\n```';
    const result = parseJsonSafe(raw);
    expect(result.score).toBe(90);
  });

  test('throws on empty input', () => {
    expect(() => parseJsonSafe('')).toThrow('Empty response from AI');
  });

  test('throws on invalid JSON', () => {
    expect(() => parseJsonSafe('not valid json')).toThrow();
  });
});

describe('ATS Score Validation', () => {
  const validateBreakdown = (breakdown) => {
    const { keywords, formatting, impact, structure, relevance } = breakdown;
    const total = keywords.score + formatting.score + impact.score + structure.score + relevance.score;
    return {
      isValid:
        keywords.score <= 25 &&
        formatting.score <= 20 &&
        impact.score <= 20 &&
        structure.score <= 20 &&
        relevance.score <= 15 &&
        total >= 0 &&
        total <= 100,
      total,
    };
  };

  test('validates a perfect score breakdown', () => {
    const breakdown = {
      keywords: { score: 25, max: 25, feedback: 'All keywords present' },
      formatting: { score: 20, max: 20, feedback: 'Clean format' },
      impact: { score: 20, max: 20, feedback: 'Strong metrics' },
      structure: { score: 20, max: 20, feedback: 'Well structured' },
      relevance: { score: 15, max: 15, feedback: 'Highly relevant' },
    };
    const { isValid, total } = validateBreakdown(breakdown);
    expect(isValid).toBe(true);
    expect(total).toBe(100);
  });

  test('detects score overflow in a category', () => {
    const breakdown = {
      keywords: { score: 30, max: 25, feedback: '' }, // exceeds max
      formatting: { score: 10, max: 20, feedback: '' },
      impact: { score: 10, max: 20, feedback: '' },
      structure: { score: 10, max: 20, feedback: '' },
      relevance: { score: 5, max: 15, feedback: '' },
    };
    const { isValid } = validateBreakdown(breakdown);
    expect(isValid).toBe(false);
  });

  test('validates a low score breakdown', () => {
    const breakdown = {
      keywords: { score: 5, max: 25, feedback: 'Few keywords' },
      formatting: { score: 5, max: 20, feedback: 'Poor format' },
      impact: { score: 2, max: 20, feedback: 'No metrics' },
      structure: { score: 3, max: 20, feedback: 'Missing sections' },
      relevance: { score: 1, max: 15, feedback: 'Not relevant' },
    };
    const { isValid, total } = validateBreakdown(breakdown);
    expect(isValid).toBe(true);
    expect(total).toBe(16);
  });
});

describe('Readiness Score Computation', () => {
  const computeReadiness = ({ resumeScore, interviewScore, gapClosure, applicationActivity }) => {
    return Math.round(
      resumeScore * 0.35 +
      interviewScore * 0.3 +
      gapClosure * 0.2 +
      applicationActivity * 0.15
    );
  };

  test('computes composite readiness correctly', () => {
    const score = computeReadiness({
      resumeScore: 80,
      interviewScore: 70,
      gapClosure: 60,
      applicationActivity: 50,
    });
    // 80*0.35 + 70*0.3 + 60*0.2 + 50*0.15 = 28 + 21 + 12 + 7.5 = 68.5 → 69
    expect(score).toBe(69);
  });

  test('returns 0 for a completely inactive student', () => {
    const score = computeReadiness({ resumeScore: 0, interviewScore: 0, gapClosure: 0, applicationActivity: 0 });
    expect(score).toBe(0);
  });

  test('returns 100 for a perfect student', () => {
    const score = computeReadiness({ resumeScore: 100, interviewScore: 100, gapClosure: 100, applicationActivity: 100 });
    expect(score).toBe(100);
  });
});
