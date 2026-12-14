const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../index');
const User = require('../models/User');
const Job = require('../models/Job');
const Application = require('../models/Application');

let token, jobId, appId;

const STUDENT = { name: 'App Test Student', email: `apptest_${Date.now()}@test.com`, password: 'Test@12345', role: 'student' };

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/careerlaunch_test');
  }
  const res = await request(app).post('/api/auth/register').send(STUDENT);
  token = res.body.data?.token;

  // Create a seed job directly in DB
  const job = await Job.create({
    title: 'App Test Job',
    company: 'App Test Co',
    type: 'internship',
    experienceLevel: 'fresher',
  });
  jobId = job._id.toString();
});

afterAll(async () => {
  await User.deleteMany({ email: STUDENT.email });
  await Job.findByIdAndDelete(jobId);
  if (appId) await Application.findByIdAndDelete(appId);
  await mongoose.connection.close();
});

describe('Applications (Kanban) API', () => {
  test('GET /api/applications/kanban - requires auth', async () => {
    const res = await request(app).get('/api/applications/kanban');
    expect(res.statusCode).toBe(401);
  });

  test('GET /api/applications/kanban - returns empty columns initially', async () => {
    const res = await request(app)
      .get('/api/applications/kanban')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.columns).toHaveProperty('saved');
    expect(res.body.data.columns).toHaveProperty('applied');
    expect(Array.isArray(res.body.data.columns.saved)).toBe(true);
  });

  test('POST /api/applications - saves a job', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({ jobId, status: 'saved' });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.application.status).toBe('saved');
    appId = res.body.data.application._id;
  });

  test('POST /api/applications - prevents duplicate', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({ jobId, status: 'saved' });
    expect(res.statusCode).toBe(409);
  });

  test('PATCH /api/applications/:id - moves to applied', async () => {
    const res = await request(app)
      .patch(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'applied' });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.application.status).toBe('applied');
  });

  test('GET /api/applications/kanban - shows in applied column', async () => {
    const res = await request(app)
      .get('/api/applications/kanban')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    const applied = res.body.data.columns.applied;
    expect(applied.some(a => a._id === appId)).toBe(true);
  });

  test('PATCH /api/applications/:id - supports notes', async () => {
    const res = await request(app)
      .patch(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ notes: 'Follow up Monday' });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.application.notes).toBe('Follow up Monday');
  });

  test('DELETE /api/applications/:id - removes the application', async () => {
    const res = await request(app)
      .delete(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    appId = null;
  });
});
