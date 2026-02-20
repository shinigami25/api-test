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
    getRepository: jest.fn().mockReturnValue({
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
    }),
  },
  connectPostgres: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../src/config/database.mongo', () => ({
  connectMongo: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('mongoose', () => ({
  connection: { readyState: 1 },
}));

// Mock sample product
const samplePgProduct = {
  id: 1,
  name: 'Test Product',
  price: 99.99,
  stock: 10,
  description: 'A test product',
  category: 'electronics',
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const sampleMongoProduct = {
  _id: 'mongo_1',
  name: 'Mongo Product',
  price: 49.99,
  stock: 25,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

// Mock the repositories
const mockPgRepo = {
  findAll: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

const mockMongoRepo = {
  findAll: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

jest.mock('../src/repositories/product.pg.repository', () => ({
  productPgRepository: mockPgRepo,
}));

jest.mock('../src/repositories/product.mongo.repository', () => ({
  productMongoRepository: mockMongoRepo,
}));

// Mock user-related modules
jest.mock('../src/repositories/user.pg.repository', () => ({
  UserRepository: {
    findByEmail: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
}));

jest.mock('../src/services/auth.service', () => ({
  AuthService: {
    register: jest.fn(),
    login: jest.fn(),
    generateToken: jest.fn(),
    verifyToken: jest.fn(),
  },
}));

import request from 'supertest';
import app from '../src/app';

describe('Products CRUD API', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Reset default mock implementations
    mockPgRepo.findAll.mockResolvedValue([]);
    mockPgRepo.findById.mockResolvedValue(null);
    mockPgRepo.create.mockImplementation((data) => Promise.resolve({
      id: 1,
      ...data,
      isActive: data.isActive ?? true,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
    mockPgRepo.update.mockResolvedValue(null);
    mockPgRepo.delete.mockResolvedValue(false);

    mockMongoRepo.findAll.mockResolvedValue([]);
    mockMongoRepo.findById.mockResolvedValue(null);
    mockMongoRepo.create.mockImplementation((data) => Promise.resolve({
      _id: 'mongo_1',
      ...data,
      isActive: data.isActive ?? true,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
    mockMongoRepo.update.mockResolvedValue(null);
    mockMongoRepo.delete.mockResolvedValue(false);
  });

  describe('POST /products', () => {
    it('should create a product with valid data', async () => {
      const productData = {
        name: 'Test Product',
        price: 99.99,
        stock: 10,
        description: 'A test product',
        category: 'electronics',
      };

      const response = await request(app)
        .post('/products?db=pg')
        .send(productData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.name).toBe(productData.name);
      expect(response.body.source).toBe('pg');
      expect(mockPgRepo.create).toHaveBeenCalledWith(expect.objectContaining({
        name: productData.name,
        price: productData.price,
        stock: productData.stock,
      }));
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(app)
        .post('/products?db=pg')
        .send({ name: 'Test' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Validation failed');
      expect(mockPgRepo.create).not.toHaveBeenCalled();
    });

    it('should return 400 for invalid price', async () => {
      const response = await request(app)
        .post('/products?db=pg')
        .send({ name: 'Test', price: -10, stock: 5 });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should return 400 for negative stock', async () => {
      const response = await request(app)
        .post('/products?db=pg')
        .send({ name: 'Test', price: 10, stock: -5 });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /products', () => {
    it('should return empty array when no products exist', async () => {
      const response = await request(app).get('/products?db=pg');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual([]);
      expect(response.body.source).toBe('pg');
    });

    it('should return list of products', async () => {
      mockPgRepo.findAll.mockResolvedValue([samplePgProduct]);

      const response = await request(app).get('/products?db=pg');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBe(1);
    });

    it('should use default db (pg) when no db param provided', async () => {
      const response = await request(app).get('/products');

      expect(response.status).toBe(200);
      expect(response.body.source).toBe('pg');
      expect(mockPgRepo.findAll).toHaveBeenCalled();
    });

    it('should indicate cache status', async () => {
      const response = await request(app).get('/products?db=pg');

      expect(response.status).toBe(200);
      expect(typeof response.body.cached).toBe('boolean');
    });
  });

  describe('GET /products/:id', () => {
    it('should return 404 for non-existent product', async () => {
      mockPgRepo.findById.mockResolvedValue(null);

      const response = await request(app).get('/products/999?db=pg');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Product not found');
    });

    it('should return product by ID', async () => {
      mockPgRepo.findById.mockResolvedValue(samplePgProduct);

      const response = await request(app).get('/products/1?db=pg');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(1);
      expect(mockPgRepo.findById).toHaveBeenCalledWith(1);
    });
  });

  describe('PUT /products/:id', () => {
    it('should return 404 for non-existent product', async () => {
      mockPgRepo.update.mockResolvedValue(null);

      const response = await request(app)
        .put('/products/999?db=pg')
        .send({ name: 'Updated Name' });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('should update product with valid data', async () => {
      const updatedProduct = { ...samplePgProduct, name: 'Updated', price: 150 };
      mockPgRepo.update.mockResolvedValue(updatedProduct);

      const response = await request(app)
        .put('/products/1?db=pg')
        .send({ name: 'Updated', price: 150 });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Updated');
      expect(mockPgRepo.update).toHaveBeenCalledWith(1, { name: 'Updated', price: 150 });
    });

    it('should return 400 for invalid update data', async () => {
      const response = await request(app)
        .put('/products/1?db=pg')
        .send({ price: -50 });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('DELETE /products/:id', () => {
    it('should return 404 for non-existent product', async () => {
      mockPgRepo.delete.mockResolvedValue(false);

      const response = await request(app).delete('/products/999?db=pg');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('should delete existing product', async () => {
      mockPgRepo.delete.mockResolvedValue(true);

      const response = await request(app).delete('/products/1?db=pg');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Product deleted successfully');
      expect(mockPgRepo.delete).toHaveBeenCalledWith(1);
    });
  });

  describe('MongoDB operations', () => {
    it('should create product in MongoDB', async () => {
      const productData = {
        name: 'Mongo Product',
        price: 49.99,
        stock: 25,
      };

      const response = await request(app)
        .post('/products?db=mongo')
        .send(productData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.source).toBe('mongo');
      expect(mockMongoRepo.create).toHaveBeenCalled();
    });

    it('should return mongo source for mongo db parameter', async () => {
      const response = await request(app).get('/products?db=mongo');

      expect(response.status).toBe(200);
      expect(response.body.source).toBe('mongo');
      expect(mockMongoRepo.findAll).toHaveBeenCalled();
    });

    it('should get product by ID from MongoDB', async () => {
      mockMongoRepo.findById.mockResolvedValue(sampleMongoProduct);

      const response = await request(app).get('/products/mongo_1?db=mongo');

      expect(response.status).toBe(200);
      expect(response.body.data._id).toBe('mongo_1');
    });
  });

  describe('Database selection', () => {
    it('should accept pg as db parameter', async () => {
      const response = await request(app).get('/products?db=pg');
      expect(response.body.source).toBe('pg');
    });

    it('should accept mongo as db parameter', async () => {
      const response = await request(app).get('/products?db=mongo');
      expect(response.body.source).toBe('mongo');
    });

    it('should default to pg for invalid db parameter', async () => {
      const response = await request(app).get('/products?db=invalid');
      expect(response.body.source).toBe('pg');
    });
  });
});
