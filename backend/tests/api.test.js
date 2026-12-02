const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test_jwt_secret_for_integration_tests';
process.env.NODE_ENV = 'test';

const app = require('../src/app');
const User = require('../src/models/User');
const Lead = require('../src/models/Lead');

let mongoServer;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

after(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Lead.deleteMany({});
  await User.deleteMany({});
});

async function registerUser(payload) {
  return request(app).post('/api/auth/register').send(payload);
}

describe('Lead Management System API Integration Tests', () => {
  it('registers first user as admin, second as sales, logs in, and protects routes', async () => {
    const unauth = await request(app).get('/api/leads');
    assert.equal(unauth.statusCode, 401);

    const adminRes = await registerUser({
      name: 'Admin User',
      email: 'admin@test.com',
      password: 'Password123!',
      department: 'Management',
    });
    assert.equal(adminRes.statusCode, 201);
    assert.equal(adminRes.body.user.role, 'admin');
    assert.ok(adminRes.body.token);
    assert.equal(adminRes.body.user.password, undefined);

    const salesRes = await registerUser({
      name: 'Sales Rep',
      email: 'sales@test.com',
      password: 'Password123!',
    });
    assert.equal(salesRes.statusCode, 201);
    assert.equal(salesRes.body.user.role, 'sales');

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'admin@test.com',
      password: 'Password123!',
    });
    assert.equal(loginRes.statusCode, 200);
    assert.ok(loginRes.body.token);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    assert.equal(meRes.statusCode, 200);
    assert.equal(meRes.body.user.email, 'admin@test.com');
  });

  it('captures leads, computes automatic Hot/Warm/Cold scores, and blocks duplicate email or phone', async () => {
    const adminRes = await registerUser({
      name: 'Admin User',
      email: 'admin@test.com',
      password: 'Password123!',
    });
    const token = adminRes.body.token;

    // Hot lead
    const hotLeadRes = await request(app)
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerName: 'Alice Enterprise',
        email: 'alice@enterprise.io',
        phone: '+1 (415) 555-9900',
        companyName: 'Enterprise Corp',
        companySize: 'enterprise',
        industry: 'SaaS',
        jobTitle: 'CTO',
        source: 'Website',
        requirements: 'Full enterprise CRM deployment',
        budget: 75000,
        interestLevel: 'urgent',
        engagementLevel: 'high',
      });

    assert.equal(hotLeadRes.statusCode, 201);
    assert.equal(hotLeadRes.body.lead.score, 100);
    assert.equal(hotLeadRes.body.lead.scoreCategory, 'Hot');

    // Duplicate email
    const dupEmailRes = await request(app)
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerName: 'Alice Clone',
        email: 'ALICE@enterprise.io',
        phone: '+1 415-555-8888',
        source: 'Referral',
        requirements: 'Duplicate email test',
      });
    assert.equal(dupEmailRes.statusCode, 409);

    // Duplicate formatted phone
    const dupPhoneRes = await request(app)
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerName: 'Bob SamePhone',
        email: 'bob@unique.io',
        phone: '14155559900',
        source: 'Referral',
        requirements: 'Duplicate phone test',
      });
    assert.equal(dupPhoneRes.statusCode, 409);

    // Cold lead
    const coldLeadRes = await request(app)
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerName: 'Charlie Startup',
        email: 'charlie@small.co',
        phone: '+1 212-555-1234',
        source: 'Cold Call',
        requirements: 'Just browsing pricing',
        budget: 0,
        interestLevel: 'low',
        engagementLevel: 'none',
      });
    assert.equal(coldLeadRes.statusCode, 201);
    assert.equal(coldLeadRes.body.lead.scoreCategory, 'Cold');
    assert.ok(coldLeadRes.body.lead.score < 40);
  });

  it('supports assignment, reassignment, status conversion, analytics, filtering, and admin user management', async () => {
    const adminRes = await registerUser({
      name: 'Admin Manager',
      email: 'admin@crm.com',
      password: 'Password123!',
    });
    const sales1Res = await registerUser({
      name: 'Rep One',
      email: 'rep1@crm.com',
      password: 'Password123!',
    });
    const sales2Res = await registerUser({
      name: 'Rep Two',
      email: 'rep2@crm.com',
      password: 'Password123!',
    });

    const adminToken = adminRes.body.token;
    const sales1Token = sales1Res.body.token;
    const rep1Id = sales1Res.body.user._id;
    const rep2Id = sales2Res.body.user._id;

    // Create two leads
    const l1 = await request(app)
      .post('/api/leads')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        customerName: 'Lead Alpha',
        email: 'alpha@corp.com',
        phone: '5551112222',
        companyName: 'Alpha Inc',
        companySize: 'mid_market',
        source: 'Website',
        requirements: 'Need CRM pipeline',
        budget: 20000,
        interestLevel: 'high',
        engagementLevel: 'medium',
      });
    const l2 = await request(app)
      .post('/api/leads')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        customerName: 'Lead Beta',
        email: 'beta@corp.com',
        phone: '5553334444',
        companyName: 'Beta LLC',
        source: 'Referral',
        requirements: 'Need analytics',
        budget: 5000,
        interestLevel: 'medium',
        engagementLevel: 'low',
      });

    const lead1Id = l1.body.lead._id;
    const lead2Id = l2.body.lead._id;

    // Sales rep cannot assign leads
    const forbiddenAssign = await request(app)
      .patch(`/api/leads/${lead1Id}/assign`)
      .set('Authorization', `Bearer ${sales1Token}`)
      .send({ assignedTo: rep1Id });
    assert.equal(forbiddenAssign.statusCode, 403);

    // Admin assigns lead1 to rep1 then reassigns to rep2
    const assignRes = await request(app)
      .patch(`/api/leads/${lead1Id}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assignedTo: rep1Id });
    assert.equal(assignRes.statusCode, 200);
    assert.equal(assignRes.body.lead.assignedTo._id, rep1Id);

    const reassignRes = await request(app)
      .patch(`/api/leads/${lead1Id}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assignedTo: rep2Id });
    assert.equal(reassignRes.statusCode, 200);
    assert.equal(reassignRes.body.lead.assignedTo._id, rep2Id);

    // Update status to Converted and add note
    const statusRes = await request(app)
      .patch(`/api/leads/${lead1Id}/status`)
      .set('Authorization', `Bearer ${sales1Token}`)
      .send({ status: 'Converted' });
    assert.equal(statusRes.statusCode, 200);
    assert.equal(statusRes.body.lead.status, 'Converted');
    assert.ok(statusRes.body.lead.convertedAt);

    const noteRes = await request(app)
      .post(`/api/leads/${lead1Id}/notes`)
      .set('Authorization', `Bearer ${sales1Token}`)
      .send({ text: 'Signed annual contract.' });
    assert.equal(noteRes.statusCode, 201);
    assert.equal(noteRes.body.lead.notes.length, 1);

    // Filter leads by assignedTo and scoreCategory
    const filtered = await request(app)
      .get(`/api/leads?assignedTo=${rep2Id}&status=Converted`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(filtered.statusCode, 200);
    assert.equal(filtered.body.leads.length, 1);
    assert.equal(filtered.body.leads[0]._id, lead1Id);

    // Analytics endpoint
    const analytics = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(analytics.statusCode, 200);
    assert.equal(analytics.body.summary.totalLeads, 2);
    assert.equal(analytics.body.summary.convertedLeads, 1);
    assert.equal(analytics.body.summary.pendingLeads, 1);
    assert.equal(analytics.body.summary.conversionRate, 50);

    // User Management (Admin only)
    const salesUsersAttempt = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${sales1Token}`);
    assert.equal(salesUsersAttempt.statusCode, 403);

    const adminUsersList = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminUsersList.statusCode, 200);
    assert.equal(adminUsersList.body.users.length, 3);

    // Delete lead2 as admin
    const delRes = await request(app)
      .delete(`/api/leads/${lead2Id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delRes.statusCode, 200);
  });
});
