const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../index');
const User = require('../models/User');
const Job = require('../models/Job');

let studentToken, officerToken, createdJobId;

const STUDENT = { name: 'Job Test Student', email: `jobtest_s_${Date.now()}@test.com`, password: 'Test@12345', role: 'student' };
const OFFICER  = { name: 'Job Test Officer', email: `jobtest_o_${Date.now()}@test.com`, password: 'Test@12345', role: 'placement_officer' };

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/careerlaunch_test');
  }
  const sRes = await request(app).post('/api/auth/register').send(STUDENT);
  studentToken = sRes.body.data?.token;
  const oRes = await request(app).post('/api/auth/register').send(OFFICER);
  officerToken = oRes.body.data?.token;
});

afterAll(async () => {
  await User.deleteMany({ email: { $in: [STUDENT.email, OFFICER.email] } });
  if (createdJobId) await Job.findByIdAndDelete(createdJobId);
  await mongoose.connection.close();
});

describe('Jobs API', () => {
  test('GET /api/jobs - returns job list without auth', async () => {
    const res = await request(app).get('/api/jobs');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.jobs)).toBe(true);
    expect(res.body.data.pagination).toBeDefined();
  });

  test('GET /api/jobs - supports type filter', async () => {
    const res = await request(app).get('/api/jobs?type=internship');
    expect(res.statusCode).toBe(200);
    res.body.data.jobs.forEach(j => expect(j.type).toBe('internship'));
  });

  test('GET /api/jobs - supports pagination', async () => {
    const res = await request(app).get('/api/jobs?page=1&limit=5');
    expect(res.statusCode).toBe(200);
    expect(res.body.data.jobs.length).toBeLessThanOrEqual(5);
  });

  test('POST /api/jobs - student cannot create a job', async () => {
    const res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Test', company: 'Test Co' });
    expect(res.statusCode).toBe(403);
  });

  test('POST /api/jobs - officer can create a job', async () => {
    const res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({
        title: 'Test Engineer Intern',
        company: 'Test Corp',
        type: 'internship',
        requiredSkills: ['JavaScript', 'React'],
        experienceLevel: 'fresher',
      });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.job.title).toBe('Test Engineer Intern');
    createdJobId = res.body.data.job._id;
  });

  test('GET /api/jobs/:id - returns single job', async () => {
    if (!createdJobId) return;
    const res = await request(app).get(`/api/jobs/${createdJobId}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.job._id).toBe(createdJobId);
  });

  test('PATCH /api/jobs/:id - officer can update', async () => {
    if (!createdJobId) return;
    const res = await request(app)
      .patch(`/api/jobs/${createdJobId}`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ location: 'Remote' });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.job.location).toBe('Remote');
  });

  test('DELETE /api/jobs/:id - officer can soft-delete', async () => {
    if (!createdJobId) return;
    const res = await request(app)
      .delete(`/api/jobs/${createdJobId}`)
      .set('Authorization', `Bearer ${officerToken}`);
    expect(res.statusCode).toBe(200);
    createdJobId = null; // already cleaned up
  });
});
