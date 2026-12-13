require('dotenv').config();
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const Incident = require('../models/Incident');

let token;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI_TEST);
  await User.deleteMany({});
  await Incident.deleteMany({});
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('Auth', () => {
  it('registers a user and returns a token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Tester', email: 'tester@example.com', password: 'secret123' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    token = res.body.token;
  });

  it('rejects a duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Tester', email: 'tester@example.com', password: 'secret123' });
    expect(res.status).toBe(400);
  });

  it('rejects a short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'a@example.com', password: '123' });
    expect(res.status).toBe(400);
  });

  it('logs in with correct credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'tester@example.com', password: 'secret123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('rejects a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'tester@example.com', password: 'wrongpass' });
    expect(res.status).toBe(401);
  });
});

describe('Incidents', () => {
  let id;

  it('blocks access without a token', async () => {
    const res = await request(app).get('/api/incidents');
    expect(res.status).toBe(401);
  });

  it('creates an incident', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'DB down', description: 'Primary unreachable', severity: 'critical' });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('open');
    id = res.body._id;
  });

  it('rejects an invalid severity', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Bad one', description: 'x', severity: 'super' });
    expect(res.status).toBe(400);
  });

  it('lists incidents with filters', async () => {
    const res = await request(app)
      .get('/api/incidents?severity=critical')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
  });

  it('treats special characters in search literally', async () => {
    const a = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Server a.b down', description: 'Test', severity: 'low' });
    const b = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Server axb down', description: 'Test', severity: 'low' });

    // Unescaped, "a.b" would also match "axb" and total would be 2
    const res = await request(app)
      .get('/api/incidents?search=a.b')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.items[0].title).toBe('Server a.b down');

    // Clean up so later tests are unaffected
    await Incident.findByIdAndDelete(a.body._id);
    await Incident.findByIdAndDelete(b.body._id);
  });

  it('does not crash on an unbalanced regex character in search', async () => {
    // Unescaped, "*" is an invalid regex and causes a 500
    const res = await request(app)
      .get('/api/incidents?search=*')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });

  it('changes status and records history', async () => {
    const res = await request(app)
      .patch(`/api/incidents/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'investigating' });
    expect(res.status).toBe(200);
    expect(res.body.statusHistory).toHaveLength(1);
  });

  it('rejects an invalid status', async () => {
    const res = await request(app)
      .patch(`/api/incidents/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'banana' });
    expect(res.status).toBe(400);
  });

  it('adds a comment', async () => {
    const res = await request(app)
      .post(`/api/incidents/${id}/comments`)
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'Looking into it' });
    expect(res.status).toBe(201);
    expect(res.body.comments).toHaveLength(1);
  });

  it('returns stats', async () => {
    const res = await request(app)
      .get('/api/incidents/stats')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.byStatus[0]._id).toBe('investigating');
  });

  it('rejects an invalid id', async () => {
    const res = await request(app)
      .get('/api/incidents/123')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
  });

  it('forbids delete for non-admins', async () => {
    const res = await request(app)
      .delete(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });
});