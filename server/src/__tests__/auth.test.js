const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../index');
const User = require('../models/User');

const TEST_USER = {
  name: 'Test Student',
  email: `test_${Date.now()}@test.com`,
  password: 'Test@12345',
  role: 'student',
};

let authToken;

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/careerlaunch_test');
  }
});

afterAll(async () => {
  await User.deleteMany({ email: TEST_USER.email });
  await mongoose.connection.close();
});

describe('Auth API', () => {
  test('POST /api/auth/register - creates a new user', async () => {
    const res = await request(app).post('/api/auth/register').send(TEST_USER);
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe(TEST_USER.email);
    expect(res.body.data.user.password).toBeUndefined();
    authToken = res.body.data.token;
  });

  test('POST /api/auth/register - rejects duplicate email', async () => {
    const res = await request(app).post('/api/auth/register').send(TEST_USER);
    expect(res.statusCode).toBe(409);
  });

  test('POST /api/auth/register - validates required fields', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'bad@test.com' });
    expect(res.statusCode).toBe(400);
  });

  test('POST /api/auth/login - returns token on valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_USER.email, password: TEST_USER.password });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.token).toBeDefined();
  });

  test('POST /api/auth/login - rejects wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_USER.email, password: 'wrongpassword' });
    expect(res.statusCode).toBe(401);
  });

  test('GET /api/auth/me - returns current user with valid token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.email).toBe(TEST_USER.email);
  });

  test('GET /api/auth/me - rejects without token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.statusCode).toBe(401);
  });
});
