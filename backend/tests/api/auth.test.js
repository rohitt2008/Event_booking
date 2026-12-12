const request = require('supertest');
const { createTestContext } = require('../helpers/testContext');

describe('Auth API', () => {
  let app;

  beforeEach(() => {
    ({ app } = createTestContext());
  });

  const newUser = { name: 'Asha Rao', email: 'asha@example.com', password: 'secret123' };

  describe('POST /api/auth/register', () => {
    it('creates an account and returns a token', async () => {
      const res = await request(app).post('/api/auth/register').send(newUser);

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({ name: 'Asha Rao', email: 'asha@example.com', role: 'user' });
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('returns 409 when the email is already registered', async () => {
      await request(app).post('/api/auth/register').send(newUser);

      const res = await request(app).post('/api/auth/register').send(newUser);

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already exists/i);
    });

    it('returns 400 with a clear message for invalid input', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...newUser, password: '1' });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/password/i);
    });

    it('returns 400 for a malformed JSON body', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .set('Content-Type', 'application/json')
        .send('{"name":');

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send(newUser);
    });

    it('returns a token for valid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: newUser.email, password: newUser.password });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user.email).toBe(newUser.email);
    });

    it('returns 401 for a wrong password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: newUser.email, password: 'nope-nope' });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid email or password');
    });
  });
});
