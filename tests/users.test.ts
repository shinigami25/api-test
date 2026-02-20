// Set environment variables before any imports
process.env.PORT = '3000';
process.env.NODE_ENV = 'test';
process.env.PG_HOST = 'localhost';
process.env.PG_PORT = '5432';
process.env.PG_USER = 'admin';
process.env.PG_PASSWORD = 'secret';
process.env.PG_DATABASE = 'assessment_db';
process.env.MONGO_URI = 'mongodb://localhost:27017/assessment_db';
process.env.REDIS_HOST = 'localhost';
process.env.REDIS_PORT = '6379';
process.env.JWT_SECRET = 'test-secret-key-for-jwt-testing-min-32-chars';
process.env.JWT_EXPIRES_IN = '7d';

// Must mock before imports
jest.mock('../src/config/env', () => ({
  env: {
    PORT: 3000,
    NODE_ENV: 'test',
    PG_HOST: 'localhost',
    PG_PORT: 5432,
    PG_USER: 'admin',
    PG_PASSWORD: 'secret',
    PG_DATABASE: 'assessment_db',
    MONGO_URI: 'mongodb://localhost:27017/assessment_db',
    REDIS_HOST: 'localhost',
    REDIS_PORT: 6379,
    JWT_SECRET: 'test-secret-key-for-jwt-testing-min-32-chars',
    JWT_EXPIRES_IN: '7d',
  },
}));

jest.mock('../src/config/redis', () => ({
  redis: {
    status: 'ready',
    connect: jest.fn().mockResolvedValue(undefined),
    on: jest.fn(),
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue('OK'),
    setex: jest.fn().mockResolvedValue('OK'),
    del: jest.fn().mockResolvedValue(1),
    keys: jest.fn().mockResolvedValue([]),
  },
  getRedisStatus: jest.fn().mockReturnValue('connected'),
}));

jest.mock('../src/config/database.pg', () => ({
  AppDataSource: {
    isInitialized: true,
    getRepository: jest.fn(),
  },
  connectPostgres: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../src/config/database.mongo', () => ({
  connectMongo: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('mongoose', () => ({
  connection: { readyState: 1 },
}));

// Mock sample user
const sampleUser = {
  id: 1,
  email: 'test@example.com',
  name: 'Test User',
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const sampleUserWithPassword = {
  ...sampleUser,
  password: 'hashed_password',
};

// Mock AuthService
const mockAuthService = {
  register: jest.fn(),
  login: jest.fn(),
  generateToken: jest.fn().mockReturnValue('mock_jwt_token'),
  verifyToken: jest.fn().mockReturnValue({ userId: 1, email: 'test@example.com' }),
};

jest.mock('../src/services/auth.service', () => ({
  AuthService: mockAuthService,
}));

// Mock the user repository
const mockUserRepo = {
  findByEmail: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
};

jest.mock('../src/repositories/user.pg.repository', () => ({
  UserRepository: mockUserRepo,
}));

// Mock product repositories to prevent errors
jest.mock('../src/repositories/product.pg.repository', () => ({
  productPgRepository: {
    findAll: jest.fn().mockResolvedValue([]),
    findById: jest.fn().mockResolvedValue(null),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
}));

jest.mock('../src/repositories/product.mongo.repository', () => ({
  productMongoRepository: {
    findAll: jest.fn().mockResolvedValue([]),
    findById: jest.fn().mockResolvedValue(null),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
}));

import request from 'supertest';
import app from '../src/app';

describe('Users Authentication API', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Reset default mock implementations
    mockUserRepo.findByEmail.mockResolvedValue(null);
    mockUserRepo.findById.mockResolvedValue(sampleUserWithPassword);

    mockAuthService.register.mockResolvedValue({
      user: sampleUser,
      token: 'mock_jwt_token',
    });

    mockAuthService.login.mockResolvedValue({
      user: sampleUser,
      token: 'mock_jwt_token',
    });
  });

  describe('POST /users/register', () => {
    it('should register a new user with valid data', async () => {
      const userData = {
        email: 'newuser@example.com',
        password: 'securePassword123',
        name: 'New User',
      };

      const response = await request(app)
        .post('/users/register')
        .send(userData);

      expect(response.status).toBe(201);
      expect(response.body.user).toBeDefined();
      expect(response.body.token).toBeDefined();
      expect(mockAuthService.register).toHaveBeenCalledWith(userData);
    });

    it('should return 400 for invalid email format', async () => {
      const response = await request(app)
        .post('/users/register')
        .send({
          email: 'invalid-email',
          password: 'securePassword123',
          name: 'Test User',
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBeDefined();
      expect(mockAuthService.register).not.toHaveBeenCalled();
    });

    it('should return 400 for short password', async () => {
      const response = await request(app)
        .post('/users/register')
        .send({
          email: 'test@example.com',
          password: 'short',
          name: 'Test User',
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBeDefined();
      expect(mockAuthService.register).not.toHaveBeenCalled();
    });

    it('should return 400 for missing name', async () => {
      const response = await request(app)
        .post('/users/register')
        .send({
          email: 'test@example.com',
          password: 'securePassword123',
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBeDefined();
      expect(mockAuthService.register).not.toHaveBeenCalled();
    });

    it('should return 409 for already registered email', async () => {
      mockAuthService.register.mockRejectedValue(new Error('Email already registered'));

      const response = await request(app)
        .post('/users/register')
        .send({
          email: 'test@example.com',
          password: 'securePassword123',
          name: 'Test User',
        });

      expect(response.status).toBe(409);
      expect(response.body.error).toBe('Email already registered');
    });
  });

  describe('POST /users/login', () => {
    it('should login with valid credentials', async () => {
      const response = await request(app)
        .post('/users/login')
        .send({
          email: 'test@example.com',
          password: 'validPassword123',
        });

      expect(response.status).toBe(200);
      expect(response.body.user).toBeDefined();
      expect(response.body.token).toBeDefined();
      expect(mockAuthService.login).toHaveBeenCalled();
    });

    it('should return 401 for invalid email', async () => {
      mockAuthService.login.mockRejectedValue(new Error('Invalid credentials'));

      const response = await request(app)
        .post('/users/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'anyPassword123',
        });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Invalid credentials');
    });

    it('should return 401 for invalid password', async () => {
      mockAuthService.login.mockRejectedValue(new Error('Invalid credentials'));

      const response = await request(app)
        .post('/users/login')
        .send({
          email: 'test@example.com',
          password: 'wrongPassword123',
        });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Invalid credentials');
    });

    it('should return 400 for missing fields', async () => {
      const response = await request(app)
        .post('/users/login')
        .send({ email: 'test@example.com' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBeDefined();
      expect(mockAuthService.login).not.toHaveBeenCalled();
    });
  });

  describe('GET /users/me', () => {
    it('should return 401 without auth token', async () => {
      const response = await request(app).get('/users/me');

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Access token required');
    });

    it('should return 401 with invalid token format', async () => {
      const response = await request(app)
        .get('/users/me')
        .set('Authorization', 'InvalidToken');

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Access token required');
    });

    it('should return user profile with valid token', async () => {
      mockAuthService.verifyToken.mockReturnValue({ userId: 1, email: 'test@example.com' });
      mockUserRepo.findById.mockResolvedValue(sampleUserWithPassword);

      const response = await request(app)
        .get('/users/me')
        .set('Authorization', 'Bearer valid_token');

      expect(response.status).toBe(200);
      expect(response.body.email).toBe(sampleUser.email);
      expect(response.body.name).toBe(sampleUser.name);
      expect(response.body.password).toBeUndefined();
    });

    it('should return 401 for inactive user', async () => {
      mockUserRepo.findById.mockResolvedValue({ ...sampleUserWithPassword, isActive: false });

      const response = await request(app)
        .get('/users/me')
        .set('Authorization', 'Bearer valid_token');

      expect(response.status).toBe(401);
    });
  });
});
