const request = require('supertest');
const app = require('../server');
const { query } = require('../database/db');

describe('Bug Tracker API Endpoints', () => {
  
  afterAll(async () => {
    // Close the sqlite database connection after all tests to prevent Jest open handles
    await query.close();
  });

  // Test Case 1: GET /api/bugs starts empty
  it('GET /api/bugs - should return an empty array initially', async () => {
    const res = await request(app).get('/api/bugs');
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(0);
  });

  // Test Case 2: POST /api/bugs validation failure
  it('POST /api/bugs - should fail validation if required fields are missing', async () => {
    const res = await request(app)
      .post('/api/bugs')
      .send({
        title: 'Only title provided'
      });
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('error');
    expect(res.body.error).toContain('Description is required');
  });

  // Test Case 3: POST /api/bugs priority validation failure
  it('POST /api/bugs - should fail validation if priority is invalid', async () => {
    const res = await request(app)
      .post('/api/bugs')
      .send({
        title: 'Invalid Priority Bug',
        description: 'This is testing incorrect priority validation',
        priority: 'Urgent'
      });
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('error');
    expect(res.body.error).toContain('Priority must be one of');
  });

  // Test Case 4: POST /api/bugs creation success
  let createdBugId;
  it('POST /api/bugs - should successfully create a bug', async () => {
    const res = await request(app)
      .post('/api/bugs')
      .send({
        title: 'Docker volume bug',
        description: 'Docker-compose volumes not persistent on windows host restarts',
        priority: 'High'
      });
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.title).toBe('Docker volume bug');
    expect(res.body.description).toBe('Docker-compose volumes not persistent on windows host restarts');
    expect(res.body.priority).toBe('High');
    expect(res.body.status).toBe('Open');
    expect(res.body).toHaveProperty('created_at');
    createdBugId = res.body.id;
  });

  // Test Case 5: PATCH /api/bugs/:id/close updates status
  it('PATCH /api/bugs/:id/close - should close an existing bug', async () => {
    const res = await request(app).patch(`/api/bugs/${createdBugId}/close`);
    expect(res.statusCode).toBe(200);
    expect(res.body.id).toBe(createdBugId);
    expect(res.body.status).toBe('Closed');
  });

  // Test Case 6: PATCH /api/bugs/:id/close returns 404 for missing bugs
  it('PATCH /api/bugs/:id/close - should return 404 for non-existent bug', async () => {
    const res = await request(app).patch('/api/bugs/99999/close');
    expect(res.statusCode).toBe(404);
    expect(res.body).toHaveProperty('error');
  });

  // Test Case 7: DELETE /api/bugs/:id removes bug
  it('DELETE /api/bugs/:id - should delete an existing bug', async () => {
    const res = await request(app).delete(`/api/bugs/${createdBugId}`);
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('message');

    // Verify it is gone from the database
    const checkRes = await request(app).get('/api/bugs');
    expect(checkRes.statusCode).toBe(200);
    expect(checkRes.body.length).toBe(0);
  });

  // Test Case 8: DELETE /api/bugs/:id returns 404 for missing bugs
  it('DELETE /api/bugs/:id - should return 404 for non-existent bug', async () => {
    const res = await request(app).delete('/api/bugs/99999');
    expect(res.statusCode).toBe(404);
    expect(res.body).toHaveProperty('error');
  });
});
