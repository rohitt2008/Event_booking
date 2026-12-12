const { AuthService } = require('../../src/services/authService');
const { TokenService } = require('../../src/services/tokenService');
const { PasswordHasher } = require('../../src/services/passwordHasher');
const { InMemoryUserRepository } = require('../../src/repositories/memory/userRepository');
const { ValidationError, ConflictError, UnauthorizedError } = require('../../src/errors');

describe('AuthService', () => {
  let authService;
  let tokenService;
  let userRepository;

  beforeEach(() => {
    userRepository = new InMemoryUserRepository();
    tokenService = new TokenService({ secret: 'test-secret', expiresIn: '1h' });
    authService = new AuthService({
      userRepository,
      passwordHasher: new PasswordHasher({ rounds: 4 }),
      tokenService,
    });
  });

  const validUser = { name: 'Asha Rao', email: 'asha@example.com', password: 'secret123' };

  describe('register', () => {
    it('creates a regular user and returns a token with the public profile', async () => {
      const result = await authService.register(validUser);

      expect(result.user).toEqual({
        id: expect.any(String),
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'user',
      });
      expect(tokenService.verify(result.token)).toMatchObject({
        sub: result.user.id,
        role: 'user',
      });
    });

    it('never stores the plain-text password', async () => {
      await authService.register(validUser);

      const stored = await userRepository.findByEmail('asha@example.com');
      expect(stored.passwordHash).toBeDefined();
      expect(stored.passwordHash).not.toBe('secret123');
      expect(stored.password).toBeUndefined();
    });

    it('normalises the email so the same address cannot register twice', async () => {
      await authService.register(validUser);

      await expect(
        authService.register({ ...validUser, email: '  ASHA@example.com ' }),
      ).rejects.toThrow(ConflictError);
    });

    it('ignores any role sent by the client', async () => {
      const result = await authService.register({ ...validUser, role: 'admin' });

      expect(result.user.role).toBe('user');
    });

    it.each([
      [{ ...validUser, name: '' }, /name/i],
      [{ ...validUser, email: 'not-an-email' }, /email/i],
      [{ ...validUser, password: '123' }, /password/i],
      [{}, /name/i],
    ])('rejects invalid input %#', async (input, message) => {
      await expect(authService.register(input)).rejects.toThrow(ValidationError);
      await expect(authService.register(input)).rejects.toThrow(message);
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await authService.register(validUser);
    });

    it('returns a token for the right credentials', async () => {
      const result = await authService.login({ email: 'Asha@Example.com', password: 'secret123' });

      expect(result.user.email).toBe('asha@example.com');
      expect(tokenService.verify(result.token).sub).toBe(result.user.id);
    });

    it('rejects a wrong password with a generic message', async () => {
      await expect(
        authService.login({ email: 'asha@example.com', password: 'wrong-password' }),
      ).rejects.toThrow(new UnauthorizedError('Invalid email or password'));
    });

    it('rejects an unknown email with the same generic message', async () => {
      await expect(
        authService.login({ email: 'nobody@example.com', password: 'secret123' }),
      ).rejects.toThrow(new UnauthorizedError('Invalid email or password'));
    });

    it('requires both email and password', async () => {
      await expect(authService.login({ email: 'asha@example.com' })).rejects.toThrow(ValidationError);
    });
  });
});

describe('TokenService', () => {
  it('rejects a token signed with a different secret', () => {
    const issuer = new TokenService({ secret: 'one', expiresIn: '1h' });
    const verifier = new TokenService({ secret: 'two', expiresIn: '1h' });
    const token = issuer.sign({ id: 'u1', role: 'user', name: 'A' });

    expect(() => verifier.verify(token)).toThrow(UnauthorizedError);
  });

  it('rejects garbage tokens', () => {
    const tokens = new TokenService({ secret: 'one', expiresIn: '1h' });

    expect(() => tokens.verify('not.a.token')).toThrow(UnauthorizedError);
  });
});
