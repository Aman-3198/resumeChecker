/**
 * Tests for roadmap skill-toggle endpoint.
 * Uses a seeded roadmap document rather than calling the AI agent.
 */
const request  = require('supertest');
const mongoose = require('mongoose');
const app      = require('../index');
const User     = require('../models/User');
const Resume   = require('../models/Resume');
const Roadmap  = require('../models/Roadmap');

let token, userId, resumeId, roadmapId, skillItemId;

const STUDENT = {
  name: 'Roadmap Test',
  email: `roadmap_${Date.now()}@test.com`,
  password: 'Test@12345',
  role: 'student',
};

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/careerlaunch_test');
  }

  const res = await request(app).post('/api/auth/register').send(STUDENT);
  token  = res.body.data?.token;
  userId = res.body.data?.user?._id;

  // Seed a done resume
  const resume = await Resume.create({
    user: userId,
    originalName: 'test.pdf',
    s3Key: 'resumes/test.pdf',
    targetRole: 'Frontend Developer',
    analysisStatus: 'done',
    atsScore: 72,
    skills: ['React', 'JavaScript'],
  });
  resumeId = resume._id.toString();

  // Seed a roadmap with 2 items
  const roadmap = await Roadmap.create({
    user: userId,
    resume: resumeId,
    targetRole: 'Frontend Developer',
    totalSkillsRequired: 5,
    skillsAlreadyHave: 2,
    gapClosurePercent: 0,
    status: 'done',
    items: [
      {
        skill: 'TypeScript',
        priority: 'high',
        currentLevel: 'none',
        requiredLevel: 'proficient',
        resources: [{ name: 'TS Handbook', url: 'https://www.typescriptlang.org/docs/', estimatedHours: 10, type: 'course' }],
        completed: false,
      },
      {
        skill: 'Testing',
        priority: 'medium',
        currentLevel: 'beginner',
        requiredLevel: 'proficient',
        resources: [{ name: 'Jest Docs', url: 'https://jestjs.io/', estimatedHours: 5, type: 'course' }],
        completed: false,
      },
    ],
  });
  roadmapId   = roadmap._id.toString();
  skillItemId = roadmap.items[0]._id.toString();
});

afterAll(async () => {
  await User.deleteMany({ email: STUDENT.email });
  await Resume.deleteMany({ user: userId });
  await Roadmap.deleteMany({ user: userId });
  await mongoose.connection.close();
});

describe('Roadmap API', () => {
  test('GET /api/roadmap/:resumeId - returns roadmap', async () => {
    const res = await request(app)
      .get(`/api/roadmap/${resumeId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.roadmap.items).toHaveLength(2);
    expect(res.body.data.roadmap.gapClosurePercent).toBe(0);
  });

  test('GET /api/roadmap/:resumeId - requires auth', async () => {
    const res = await request(app).get(`/api/roadmap/${resumeId}`);
    expect(res.statusCode).toBe(401);
  });

  test('PATCH toggle - marks skill complete', async () => {
    const res = await request(app)
      .patch(`/api/roadmap/${resumeId}/skills/${skillItemId}/toggle`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);

    const item = res.body.data.roadmap.items.find((i) => i._id === skillItemId);
    expect(item.completed).toBe(true);
    // 1 of 2 items done = 50%
    expect(res.body.data.roadmap.gapClosurePercent).toBe(50);
  });

  test('PATCH toggle - marks skill incomplete again', async () => {
    const res = await request(app)
      .patch(`/api/roadmap/${resumeId}/skills/${skillItemId}/toggle`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);

    const item = res.body.data.roadmap.items.find((i) => i._id === skillItemId);
    expect(item.completed).toBe(false);
    expect(res.body.data.roadmap.gapClosurePercent).toBe(0);
  });

  test('PATCH toggle - 404 for wrong skillId', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const res = await request(app)
      .patch(`/api/roadmap/${resumeId}/skills/${fakeId}/toggle`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(404);
  });
});
