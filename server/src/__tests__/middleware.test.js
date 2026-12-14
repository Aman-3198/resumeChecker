/**
 * Tests for middleware: sanitise, validate, and error handler behaviour.
 */
const sanitiseModule = require('../middleware/sanitise');
const { parseJsonSafe } = require('../utils/parseJson');

// ── sanitise middleware ───────────────────────────────────────────────────────
describe('sanitise middleware', () => {
  const makeReq = (body) => ({ body });
  const next = jest.fn();

  beforeEach(() => next.mockClear());

  test('strips HTML tags from string fields', () => {
    const req = makeReq({ name: '<script>alert(1)</script>Hello' });
    sanitiseModule(req, {}, next);
    expect(req.body.name).toBe('Hello');
    expect(next).toHaveBeenCalled();
  });

  test('trims whitespace from string fields', () => {
    const req = makeReq({ email: '  test@example.com  ' });
    sanitiseModule(req, {}, next);
    expect(req.body.email).toBe('test@example.com');
  });

  test('recursively sanitises nested objects', () => {
    const req = makeReq({ data: { title: '<b>Job</b> Title' } });
    sanitiseModule(req, {}, next);
    expect(req.body.data.title).toBe('Job Title');
  });

  test('sanitises arrays of strings', () => {
    const req = makeReq({ skills: ['<em>React</em>', 'Node.js'] });
    sanitiseModule(req, {}, next);
    expect(req.body.skills).toEqual(['React', 'Node.js']);
  });

  test('leaves numbers and booleans unchanged', () => {
    const req = makeReq({ score: 85, active: true });
    sanitiseModule(req, {}, next);
    expect(req.body.score).toBe(85);
    expect(req.body.active).toBe(true);
  });

  test('handles null body gracefully', () => {
    const req = { body: null };
    expect(() => sanitiseModule(req, {}, next)).not.toThrow();
    expect(next).toHaveBeenCalled();
  });
});

// ── parseJsonSafe (re-verify) ─────────────────────────────────────────────────
describe('parseJsonSafe edge cases', () => {
  test('handles deeply nested JSON', () => {
    const result = parseJsonSafe('{"a":{"b":{"c":42}}}');
    expect(result.a.b.c).toBe(42);
  });

  test('handles arrays at root', () => {
    const result = parseJsonSafe('[1,2,3]');
    expect(result).toEqual([1, 2, 3]);
  });

  test('strips leading/trailing whitespace before parsing', () => {
    const result = parseJsonSafe('  { "x": 1 }  ');
    expect(result.x).toBe(1);
  });

  test('strips json fence with extra whitespace', () => {
    const result = parseJsonSafe('```json\n  { "y": 2 }  \n```');
    expect(result.y).toBe(2);
  });
});

// ── Schema validation ─────────────────────────────────────────────────────────
describe('Zod schemas', () => {
  const { CreateJobSchema, CreateApplicationSchema, StartInterviewSchema } =
    require('../utils/schemas');

  test('CreateJobSchema - accepts valid job', () => {
    const result = CreateJobSchema.safeParse({
      title: 'Software Intern',
      company: 'TechCorp',
      type: 'internship',
    });
    expect(result.success).toBe(true);
  });

  test('CreateJobSchema - rejects missing company', () => {
    const result = CreateJobSchema.safeParse({ title: 'Role' });
    expect(result.success).toBe(false);
  });

  test('CreateJobSchema - rejects invalid type', () => {
    const result = CreateJobSchema.safeParse({
      title: 'Role',
      company: 'Co',
      type: 'gig',
    });
    expect(result.success).toBe(false);
  });

  test('CreateApplicationSchema - requires jobId', () => {
    const result = CreateApplicationSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  test('CreateApplicationSchema - accepts valid payload', () => {
    const result = CreateApplicationSchema.safeParse({
      jobId: '64abc123def456789012',
      status: 'applied',
    });
    expect(result.success).toBe(true);
  });

  test('StartInterviewSchema - requires targetRole', () => {
    const result = StartInterviewSchema.safeParse({ mode: 'text' });
    expect(result.success).toBe(false);
  });

  test('StartInterviewSchema - defaults numQuestions to 5', () => {
    const result = StartInterviewSchema.safeParse({ targetRole: 'Dev' });
    expect(result.success).toBe(true);
    expect(result.data.numQuestions).toBe(5);
  });
});
