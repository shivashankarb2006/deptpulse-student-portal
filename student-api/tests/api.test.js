const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

// Configure isolated test environment secrets before importing app modules.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = crypto.randomBytes(48).toString('hex');
process.env.JWT_REFRESH_SECRET = crypto.randomBytes(48).toString('hex');
process.env.JWT_EXPIRES_IN = '7d';
process.env.JWT_REFRESH_EXPIRES_IN = '30d';
process.env.CLIENT_URL = 'http://localhost:5173';

const { connectDB, disconnectDB, isDbConnected } = require('../config/db');
const { createApp } = require('../app');
const User = require('../models/User');
const Student = require('../models/Student');
const RefreshToken = require('../models/RefreshToken');
const { hashToken } = require('../utils/tokenUtils');

let mongoServer;
let app;

const TEST_USER = {
  name: 'Department Admin',
  email: 'admin.test@college.edu',
  password: 'Password123'
};

const registerAndGetAuth = async (user = TEST_USER) => {
  const res = await request(app).post('/api/auth/register').send(user);
  assert.equal(res.status, 201);
  return res.body.data;
};

describe('Program 07 — Student Management REST API', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    process.env.MONGODB_URI = uri;
    await connectDB(uri);
    await Promise.all([User.init(), Student.init(), RefreshToken.init()]);
    app = createApp();
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Student.deleteMany({}),
      RefreshToken.deleteMany({})
    ]);
  });

  describe('1. Server Health, Database & Security Baseline', () => {
    it('GET /health returns ok status and reports connected database', async () => {
      const res = await request(app).get('/health');
      assert.equal(res.status, 200);
      assert.equal(res.body.status, 'ok');
      assert.equal(res.body.database, 'connected');
      assert.equal(isDbConnected(), true);
      assert.equal(mongoose.connection.readyState, 1);
    });

    it('Sets Helmet security headers and removes X-Powered-By', async () => {
      const res = await request(app).get('/health');
      assert.equal(res.headers['x-powered-by'], undefined);
      assert.ok(res.headers['x-content-type-options']);
      assert.ok(res.headers['x-frame-options']);
    });

    it('Rejects disallowed browser origins via CORS allowlist', async () => {
      const res = await request(app)
        .get('/health')
        .set('Origin', 'https://malicious-example.invalid');
      assert.equal(res.status, 403);
      assert.equal(res.body.success, false);
    });

    it('Returns 404 JSON response for unknown routes', async () => {
      const res = await request(app).get('/api/does-not-exist');
      assert.equal(res.status, 404);
      assert.equal(res.body.success, false);
      assert.match(res.body.message, /Route not found/i);
    });

    it('Handles malformed JSON payloads cleanly with 400', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{invalid json');
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
    });

    it('Serverless entrypoint (api/index.js) serves /health and caches MongoDB connection', async () => {
      const serverlessHandler = require('../api/index');
      const res = await request(serverlessHandler).get('/health');
      assert.equal(res.status, 200);
      assert.equal(res.body.status, 'ok');
      assert.equal(res.body.database, 'connected');
      assert.equal(await connectDB(process.env.MONGODB_URI), mongoose.connection);
    });

    it('Serverless entrypoint returns 500 safely if required env vars are missing', async () => {
      const originalSecret = process.env.JWT_SECRET;
      delete process.env.JWT_SECRET;
      try {
        const serverlessHandler = require('../api/index');
        const res = await request(serverlessHandler).get('/health');
        assert.equal(res.status, 500);
        assert.equal(res.body.success, false);
      } finally {
        process.env.JWT_SECRET = originalSecret;
      }
    });
  });

  describe('2. Authentication & JWT Security', () => {
    it('POST /api/auth/register creates user with hashed password, hashed refresh token, and 7d access token', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...TEST_USER, role: 'admin' });

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.accessToken);
      assert.ok(res.body.data.refreshToken);
      assert.equal(res.body.data.expiresIn, '7d');
      assert.equal(res.body.data.user.password, undefined);
      assert.equal(res.body.data.user.role, 'user', 'Must prevent client-supplied role escalation');

      const decoded = jwt.verify(res.body.data.accessToken, process.env.JWT_SECRET);
      assert.equal(decoded.exp - decoded.iat, 7 * 24 * 60 * 60);
      assert.equal(decoded.type, 'access');

      const savedUser = await User.findOne({ email: TEST_USER.email }).select('+password');
      assert.ok(savedUser);
      assert.notEqual(savedUser.password, TEST_USER.password);
      assert.match(savedUser.password, /^\$2[aby]\$/);

      const savedRefresh = await RefreshToken.findOne({ user: savedUser._id });
      assert.ok(savedRefresh);
      assert.notEqual(savedRefresh.tokenHash, res.body.data.refreshToken);
      assert.equal(savedRefresh.tokenHash, hashToken(res.body.data.refreshToken));
    });

    it('POST /api/auth/register rejects duplicate email with 409', async () => {
      await registerAndGetAuth();
      const res = await request(app).post('/api/auth/register').send(TEST_USER);
      assert.equal(res.status, 409);
      assert.equal(res.body.success, false);
    });

    it('POST /api/auth/register validates email and password strength', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'bad-email',
        password: 'weak'
      });
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
      assert.ok(Array.isArray(res.body.errors));
      assert.ok(res.body.errors.length >= 2);
    });

    it('POST /api/auth/login succeeds with valid credentials', async () => {
      await registerAndGetAuth();
      const res = await request(app).post('/api/auth/login').send({
        email: TEST_USER.email,
        password: TEST_USER.password
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.accessToken);
      assert.ok(res.body.data.refreshToken);
      assert.equal(res.body.data.user.password, undefined);
    });

    it('POST /api/auth/login rejects invalid credentials with 401', async () => {
      await registerAndGetAuth();
      const wrongPass = await request(app).post('/api/auth/login').send({
        email: TEST_USER.email,
        password: 'WrongPassword123'
      });
      assert.equal(wrongPass.status, 401);
      assert.equal(wrongPass.body.success, false);

      const unknownEmail = await request(app).post('/api/auth/login').send({
        email: 'nobody@college.edu',
        password: 'Password123'
      });
      assert.equal(unknownEmail.status, 401);
      assert.equal(unknownEmail.body.success, false);
    });

    it('Rejects protected /api/students requests without token, with invalid token, expired token, or refresh token', async () => {
      const auth = await registerAndGetAuth();

      const noToken = await request(app).get('/api/students');
      assert.equal(noToken.status, 401);

      const invalidToken = await request(app)
        .get('/api/students')
        .set('Authorization', 'Bearer not.a.valid.token');
      assert.equal(invalidToken.status, 401);

      const expiredToken = jwt.sign(
        { sub: auth.user.id, email: auth.user.email, role: 'user', type: 'access' },
        process.env.JWT_SECRET,
        { expiresIn: '-10s' }
      );
      const expiredRes = await request(app)
        .get('/api/students')
        .set('Authorization', `Bearer ${expiredToken}`);
      assert.equal(expiredRes.status, 401);

      const wrongTypeRes = await request(app)
        .get('/api/students')
        .set('Authorization', `Bearer ${auth.refreshToken}`);
      assert.equal(wrongTypeRes.status, 401);
    });

    it('GET /api/auth/me returns current authenticated user', async () => {
      const auth = await registerAndGetAuth();
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${auth.accessToken}`);
      assert.equal(res.status, 200);
      assert.equal(res.body.data.email, TEST_USER.email);
      assert.equal(res.body.data.password, undefined);
    });

    it('POST /api/auth/refresh rotates refresh tokens and blocks reuse of revoked tokens', async () => {
      const auth = await registerAndGetAuth();

      const refreshed = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: auth.refreshToken });

      assert.equal(refreshed.status, 200);
      assert.equal(refreshed.body.success, true);
      assert.ok(refreshed.body.data.accessToken);
      assert.ok(refreshed.body.data.refreshToken);
      assert.notEqual(refreshed.body.data.refreshToken, auth.refreshToken);

      // Presenting the already-rotated token triggers reuse detection.
      const reuse = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: auth.refreshToken });
      assert.equal(reuse.status, 401);

      // Because reuse was detected, the newer token in the chain is also revoked.
      const afterReuse = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: refreshed.body.data.refreshToken });
      assert.equal(afterReuse.status, 401);
    });

    it('POST /api/auth/logout revokes refresh token', async () => {
      const auth = await registerAndGetAuth();
      const logoutRes = await request(app)
        .post('/api/auth/logout')
        .send({ refreshToken: auth.refreshToken });
      assert.equal(logoutRes.status, 200);

      const refreshAfterLogout = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: auth.refreshToken });
      assert.equal(refreshAfterLogout.status, 401);
    });
  });

  describe('3. Student CRUD REST API & Validation', () => {
    it('POST, GET (all & by ID), PUT (full replace), PATCH (partial), DELETE (204)', async () => {
      const auth = await registerAndGetAuth();
      const bearer = `Bearer ${auth.accessToken}`;

      // CREATE
      const created = await request(app)
        .post('/api/students')
        .set('Authorization', bearer)
        .send({
          name: '  Aarav Sharma  ',
          rollNumber: 'cs2026001',
          email: 'AARAV@COLLEGE.EDU',
          department: 'Computer Science',
          message: 'Submitted via contact form integration test',
          marks: [
            { subject: 'DBMS', score: 88 },
            { subject: 'Networks', score: 92 }
          ],
          isActive: true
        });

      assert.equal(created.status, 201);
      assert.equal(created.body.success, true);
      assert.equal(created.body.data.name, 'Aarav Sharma');
      assert.equal(created.body.data.rollNumber, 'CS2026001');
      assert.equal(created.body.data.email, 'aarav@college.edu');
      assert.equal(created.body.data.averageMarks, 90);
      assert.equal(created.body.data.department, 'Computer Science');
      assert.equal(created.body.data.message, 'Submitted via contact form integration test');

      const studentId = created.body.data._id;

      // Verify persistence directly in MongoDB
      const dbDoc = await Student.findById(studentId);
      assert.ok(dbDoc);
      assert.equal(dbDoc.rollNumber, 'CS2026001');

      // READ ALL
      const listRes = await request(app)
        .get('/api/students')
        .set('Authorization', bearer);
      assert.equal(listRes.status, 200);
      assert.equal(listRes.body.success, true);
      assert.equal(listRes.body.total, 1);
      assert.equal(listRes.body.page, 1);
      assert.equal(listRes.body.limit, 10);
      assert.equal(listRes.body.totalPages, 1);
      assert.equal(listRes.body.data.length, 1);

      // READ BY ID
      const byIdRes = await request(app)
        .get(`/api/students/${studentId}`)
        .set('Authorization', bearer);
      assert.equal(byIdRes.status, 200);
      assert.equal(byIdRes.body.data._id, studentId);

      // PATCH (partial update — leaves marks and email untouched)
      const patchRes = await request(app)
        .patch(`/api/students/${studentId}`)
        .set('Authorization', bearer)
        .send({ isActive: false, name: 'Aarav S.' });
      assert.equal(patchRes.status, 200);
      assert.equal(patchRes.body.data.isActive, false);
      assert.equal(patchRes.body.data.name, 'Aarav S.');
      assert.equal(patchRes.body.data.email, 'aarav@college.edu');
      assert.equal(patchRes.body.data.marks.length, 2);

      // PUT (full replacement — omitted optional fields reset to defaults)
      const putRes = await request(app)
        .put(`/api/students/${studentId}`)
        .set('Authorization', bearer)
        .send({
          name: 'Aarav Sharma Replaced',
          rollNumber: 'CS2026001',
          email: 'aarav.new@college.edu'
        });
      assert.equal(putRes.status, 200);
      assert.equal(putRes.body.data.name, 'Aarav Sharma Replaced');
      assert.equal(putRes.body.data.email, 'aarav.new@college.edu');
      assert.deepEqual(putRes.body.data.marks, []);
      assert.equal(putRes.body.data.isActive, true);
      assert.equal(putRes.body.data.department, '');
      assert.equal(putRes.body.data.message, '');

      // DELETE (204 with empty response body)
      const deleteRes = await request(app)
        .delete(`/api/students/${studentId}`)
        .set('Authorization', bearer);
      assert.equal(deleteRes.status, 204);
      assert.equal(deleteRes.text, '');

      // Subsequent GET returns 404
      const afterDelete = await request(app)
        .get(`/api/students/${studentId}`)
        .set('Authorization', bearer);
      assert.equal(afterDelete.status, 404);
      assert.equal(afterDelete.body.success, false);
      assert.equal(afterDelete.body.message, 'Student not found');
    });

    it('Rejects invalid ObjectId with 400 and missing valid ObjectId with 404', async () => {
      const auth = await registerAndGetAuth();
      const bearer = `Bearer ${auth.accessToken}`;

      const invalidId = await request(app)
        .get('/api/students/not-an-object-id')
        .set('Authorization', bearer);
      assert.equal(invalidId.status, 400);
      assert.equal(invalidId.body.success, false);

      const missingId = new mongoose.Types.ObjectId().toString();
      const missingRes = await request(app)
        .get(`/api/students/${missingId}`)
        .set('Authorization', bearer);
      assert.equal(missingRes.status, 404);
      assert.equal(missingRes.body.message, 'Student not found');
    });

    it('Returns 409 on duplicate rollNumber and duplicate email', async () => {
      const auth = await registerAndGetAuth();
      const bearer = `Bearer ${auth.accessToken}`;

      await request(app)
        .post('/api/students')
        .set('Authorization', bearer)
        .send({
          name: 'Student One',
          rollNumber: 'CS100',
          email: 'one@college.edu'
        });

      const dupRoll = await request(app)
        .post('/api/students')
        .set('Authorization', bearer)
        .send({
          name: 'Student Two',
          rollNumber: 'cs100',
          email: 'two@college.edu'
        });
      assert.equal(dupRoll.status, 409);
      assert.equal(dupRoll.body.success, false);
      assert.match(dupRoll.body.message, /rollNumber/i);

      const dupEmail = await request(app)
        .post('/api/students')
        .set('Authorization', bearer)
        .send({
          name: 'Student Three',
          rollNumber: 'CS101',
          email: 'ONE@college.edu'
        });
      assert.equal(dupEmail.status, 409);
      assert.equal(dupEmail.body.success, false);
      assert.match(dupEmail.body.message, /email/i);
    });

    it('Validates marks range, email format, required fields, and empty PATCH', async () => {
      const auth = await registerAndGetAuth();
      const bearer = `Bearer ${auth.accessToken}`;

      const badScore = await request(app)
        .post('/api/students')
        .set('Authorization', bearer)
        .send({
          name: 'Bad Score',
          rollNumber: 'CS200',
          email: 'badscore@college.edu',
          marks: [{ subject: 'Math', score: 105 }]
        });
      assert.equal(badScore.status, 400);

      const negativeScore = await request(app)
        .post('/api/students')
        .set('Authorization', bearer)
        .send({
          name: 'Negative Score',
          rollNumber: 'CS201',
          email: 'neg@college.edu',
          marks: [{ subject: 'Math', score: -5 }]
        });
      assert.equal(negativeScore.status, 400);

      const valid = await request(app)
        .post('/api/students')
        .set('Authorization', bearer)
        .send({
          name: 'Valid Student',
          rollNumber: 'CS202',
          email: 'valid@college.edu'
        });
      assert.equal(valid.status, 201);

      const emptyPatch = await request(app)
        .patch(`/api/students/${valid.body.data._id}`)
        .set('Authorization', bearer)
        .send({});
      assert.equal(emptyPatch.status, 400);

      // NoSQL operator injection key should be stripped cleanly
      const injected = await request(app)
        .patch(`/api/students/${valid.body.data._id}`)
        .set('Authorization', bearer)
        .send({ $set: { rollNumber: 'HACKED' } });
      assert.equal(injected.status, 400);
    });
  });

  describe('4. Pagination, Search, and Sorting', () => {
    it('Paginates, searches names safely, and sorts by computed average marks', async () => {
      const auth = await registerAndGetAuth();
      const bearer = `Bearer ${auth.accessToken}`;

      await Student.insertMany([
        {
          name: 'Raghav Rao',
          rollNumber: 'CS301',
          email: 'raghav@college.edu',
          marks: [
            { subject: 'Math', score: 60 },
            { subject: 'CS', score: 70 }
          ]
        },
        {
          name: 'Priya Menon',
          rollNumber: 'CS302',
          email: 'priya@college.edu',
          marks: [
            { subject: 'Math', score: 95 },
            { subject: 'CS', score: 95 }
          ]
        },
        {
          name: 'Rahul Nair',
          rollNumber: 'CS303',
          email: 'rahul@college.edu',
          marks: [
            { subject: 'Math', score: 80 },
            { subject: 'CS', score: 90 }
          ]
        },
        {
          name: 'Neha Kulkarni',
          rollNumber: 'CS304',
          email: 'neha@college.edu',
          marks: [
            { subject: 'Math', score: 75 },
            { subject: 'CS', score: 85 }
          ]
        },
        {
          name: 'Kiran Das',
          rollNumber: 'CS305',
          email: 'kiran@college.edu',
          marks: []
        }
      ]);

      // Pagination check
      const page1 = await request(app)
        .get('/api/students?page=1&limit=2&sort=marks')
        .set('Authorization', bearer);
      assert.equal(page1.status, 200);
      assert.equal(page1.body.total, 5);
      assert.equal(page1.body.page, 1);
      assert.equal(page1.body.limit, 2);
      assert.equal(page1.body.totalPages, 3);
      assert.equal(page1.body.data.length, 2);
      assert.equal(page1.body.data[0].name, 'Priya Menon');
      assert.equal(page1.body.data[0].averageMarks, 95);
      assert.equal(page1.body.data[1].name, 'Rahul Nair');
      assert.equal(page1.body.data[1].averageMarks, 85);

      const page2 = await request(app)
        .get('/api/students?page=2&limit=2&sort=marks')
        .set('Authorization', bearer);
      assert.equal(page2.status, 200);
      assert.equal(page2.body.data[0].name, 'Neha Kulkarni');
      assert.equal(page2.body.data[0].averageMarks, 80);
      assert.equal(page2.body.data[1].name, 'Raghav Rao');
      assert.equal(page2.body.data[1].averageMarks, 65);

      // Ascending marks sort
      const ascRes = await request(app)
        .get('/api/students?sort=marks_asc')
        .set('Authorization', bearer);
      assert.equal(ascRes.status, 200);
      assert.equal(ascRes.body.data[0].name, 'Kiran Das');
      assert.equal(ascRes.body.data[0].averageMarks, 0);
      assert.equal(ascRes.body.data[4].name, 'Priya Menon');

      // Case-insensitive safe name search
      const searchRes = await request(app)
        .get('/api/students?search=ra&sort=marks')
        .set('Authorization', bearer);
      assert.equal(searchRes.status, 200);
      assert.equal(searchRes.body.total, 3);
      assert.deepEqual(
        searchRes.body.data.map((s) => s.name),
        ['Rahul Nair', 'Raghav Rao', 'Kiran Das']
      );

      // Regex injection safety check (".*" must match literal ".*", NOT all students)
      const regexSafe = await request(app)
        .get('/api/students?search=.*')
        .set('Authorization', bearer);
      assert.equal(regexSafe.status, 200);
      assert.equal(regexSafe.body.total, 0);

      // Excessive limit rejected
      const badLimit = await request(app)
        .get('/api/students?limit=500')
        .set('Authorization', bearer);
      assert.equal(badLimit.status, 400);

      // Invalid sort parameter rejected
      const badSort = await request(app)
        .get('/api/students?sort=password')
        .set('Authorization', bearer);
      assert.equal(badSort.status, 400);
    });
  });
});
