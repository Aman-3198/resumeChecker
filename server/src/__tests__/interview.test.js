/**
 * Integration tests for interview session lifecycle.
 * Mocks the AI agent so no Gemini key is needed.
 */
const request  = require('supertest');
const mongoose = require('mongoose');
const app      = require('../index');
const User     = require('../models/User');
const InterviewSession = require('../models/InterviewSession');

// ── Mock the AI agent to avoid real API calls ─────────────────────────────────
jest.mock('../agents/interviewCoachAgent', () => ({
  generateQuestions: jest.fn().mockResolvedValue({
    questions: [
      'Tell me about yourself.',
      'What is a closure in JavaScript?',
      'Describe a challenging project you worked on.',
    ],
  }),
  evaluateAnswer: jest.fn().mockResolvedValue({
    scores: { clarity: 7, technicalDepth: 6, structure: 7, confidence: 8 },
    overallScore: 7,
    feedback: 'Good answer. Try to be more specific with examples.',
  }),
  generateFinalFeedback: jest.fn().mockResolvedValue({
    overallScore: 70,
    finalFeedback: {
      strengths: ['Clear communication', 'Good structure'],
      areasToImprove: ['More technical depth needed'],
      overallComment: 'Solid performance overall.',
      recommendedResources: ['https://javascript.info'],
    },
  }),
}));

let token, userId, sessionId;

const STUDENT = {
  name: 'Interview Test',
  email: `interview_${Date.now()}@test.com`,
  password: 'Test@12345',
  role: 'student',
};

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/careerlaunch_test'
    );
  }
  const res = await request(app).post('/api/auth/register').send(STUDENT);
  token  = res.body.data?.token;
  userId = res.body.data?.user?._id;
});

afterAll(async () => {
  await User.deleteMany({ email: STUDENT.email });
  await InterviewSession.deleteMany({ user: userId });
  await mongoose.connection.close();
});

describe('Interview Session Lifecycle', () => {
  test('POST /api/interviews/sessions - starts a session with questions', async () => {
    const res = await request(app)
      .post('/api/interviews/sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({ targetRole: 'Frontend Developer', numQuestions: 3 });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.session.questions).toHaveLength(3);
    expect(res.body.data.session.status).toBe('active');
    sessionId = res.body.data.session._id;
  });

  test('POST /api/interviews/sessions - validates targetRole required', async () => {
    const res = await request(app)
      .post('/api/interviews/sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({ mode: 'text' });
    expect(res.statusCode).toBe(400);
  });

  test('GET /api/interviews/sessions - lists sessions', async () => {
    const res = await request(app)
      .get('/api/interviews/sessions')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.sessions.length).toBeGreaterThan(0);
  });

  test('GET /api/interviews/sessions/:id - gets session detail', async () => {
    const res = await request(app)
      .get(`/api/interviews/sessions/${sessionId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.session._id).toBe(sessionId);
  });

  test('POST /sessions/:id/answers - submits first answer and gets evaluation', async () => {
    const res = await request(app)
      .post(`/api/interviews/sessions/${sessionId}/answers`)
      .set('Authorization', `Bearer ${token}`)
      .send({ questionIndex: 0, answer: 'I am a passionate developer...' });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.evaluation.overallScore).toBe(7);
    expect(res.body.data.evaluation.scores.clarity).toBe(7);
    expect(res.body.data.answeredCount).toBe(1);
  });

  test('POST /sessions/:id/answers - submits remaining answers', async () => {
    for (const [i, ans] of [
      [1, 'A closure is a function that captures its lexical scope.'],
      [2, 'I built a full-stack app using React and Node.js.'],
    ]) {
      const res = await request(app)
        .post(`/api/interviews/sessions/${sessionId}/answers`)
        .set('Authorization', `Bearer ${token}`)
        .send({ questionIndex: i, answer: ans });
      expect(res.statusCode).toBe(200);
    }
  });

  test('POST /sessions/:id/answers - validates answer required', async () => {
    const res = await request(app)
      .post(`/api/interviews/sessions/${sessionId}/answers`)
      .set('Authorization', `Bearer ${token}`)
      .send({ questionIndex: 0, answer: '' });
    expect(res.statusCode).toBe(400);
  });

  test('POST /sessions/:id/complete - completes session with final feedback', async () => {
    const res = await request(app)
      .post(`/api/interviews/sessions/${sessionId}/complete`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.session.status).toBe('completed');
    expect(res.body.data.session.overallScore).toBe(70);
    expect(res.body.data.session.finalFeedback.strengths.length).toBeGreaterThan(0);
  });

  test('POST /sessions/:id/complete - cannot complete twice', async () => {
    const res = await request(app)
      .post(`/api/interviews/sessions/${sessionId}/complete`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(400);
  });
});
