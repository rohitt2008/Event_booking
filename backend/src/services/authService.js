const { ValidationError, ConflictError, UnauthorizedError } = require('../errors');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

/** Handles sign-up and sign-in. New accounts are always regular users. */
class AuthService {
  constructor({ userRepository, passwordHasher, tokenService }) {
    this.users = userRepository;
    this.hasher = passwordHasher;
    this.tokens = tokenService;
  }

  async register({ name, email, password } = {}) {
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = normaliseEmail(email);

    if (!cleanName) throw new ValidationError('Name is required');
    if (!EMAIL_PATTERN.test(cleanEmail)) throw new ValidationError('A valid email is required');
    if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
      throw new ValidationError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
    }
    if (await this.users.findByEmail(cleanEmail)) {
      throw new ConflictError('An account with this email already exists');
    }

    const user = await this.users.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash: await this.hasher.hash(password),
      role: 'user',
    });
    return this.issueSession(user);
  }

  async login({ email, password } = {}) {
    if (!email || !password) throw new ValidationError('Email and password are required');

    const user = await this.users.findByEmail(normaliseEmail(email));
    // Same message for both cases so the API does not reveal which emails exist.
    if (!user || !(await this.hasher.matches(password, user.passwordHash))) {
      throw new UnauthorizedError('Invalid email or password');
    }
    return this.issueSession(user);
  }

  issueSession(user) {
    const profile = toPublicUser(user);
    return { token: this.tokens.sign(profile), user: profile };
  }
}

function normaliseEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function toPublicUser({ id, name, email, role }) {
  return { id, name, email, role };
}

module.exports = { AuthService };
