import { productPgRepository } from '../repositories/product.pg.repository';
import { productMongoRepository } from '../repositories/product.mongo.repository';
import { cacheService, CACHE_CONFIG, CACHE_KEYS } from './cache.service';
import { CreateProductInput, UpdateProductInput, DbType } from '../validators/product.validator';
import { Product } from '../models/Product.entity';
import { IProduct } from '../models/Product.schema';

type ProductResult = Product | IProduct;

interface GetAllResult {
  data: ProductResult[];
  cached: boolean;
  source: DbType;
}

interface GetByIdResult {
  data: ProductResult | null;
  cached: boolean;
  source: DbType;
}

interface MutationResult {
  data: ProductResult | null;
  source: DbType;
}

interface DeleteResult {
  success: boolean;
  source: DbType;
}

export const productService = {
  async getAllProducts(dbType: DbType = 'pg'): Promise<GetAllResult> {
    const cacheKey = CACHE_KEYS.productsList(dbType);

    // Check cache first
    const cached = await cacheService.get<ProductResult[]>(cacheKey);
    if (cached) {
      return { data: cached, cached: true, source: dbType };
    }

    // Cache miss - fetch from database
    const data = dbType === 'pg'
      ? await productPgRepository.findAll()
      : await productMongoRepository.findAll();

    // Store in cache
    await cacheService.set(cacheKey, data, CACHE_CONFIG.PRODUCTS_LIST);

    return { data, cached: false, source: dbType };
  },

  async getProductById(id: string, dbType: DbType = 'pg'): Promise<GetByIdResult> {
    const cacheKey = CACHE_KEYS.productDetail(dbType, id);

    // Check cache first
    const cached = await cacheService.get<ProductResult>(cacheKey);
    if (cached) {
      return { data: cached, cached: true, source: dbType };
    }

    // Cache miss - fetch from database
    const data = dbType === 'pg'
      ? await productPgRepository.findById(parseInt(id, 10))
      : await productMongoRepository.findById(id);

    // Store in cache if found
    if (data) {
      await cacheService.set(cacheKey, data, CACHE_CONFIG.PRODUCT_DETAIL);
    }

    return { data, cached: false, source: dbType };
  },

  async createProduct(input: CreateProductInput, dbType: DbType = 'pg'): Promise<MutationResult> {
    const data = dbType === 'pg'
      ? await productPgRepository.create(input)
      : await productMongoRepository.create(input);

    // Invalidate list cache
    await cacheService.delete(CACHE_KEYS.productsList(dbType));

    return { data, source: dbType };
  },

  async updateProduct(id: string, input: UpdateProductInput, dbType: DbType = 'pg'): Promise<MutationResult> {
    const data = dbType === 'pg'
      ? await productPgRepository.update(parseInt(id, 10), input)
      : await productMongoRepository.update(id, input);

    if (data) {
      // Invalidate both item cache and list cache
      await cacheService.delete(CACHE_KEYS.productDetail(dbType, id));
      await cacheService.delete(CACHE_KEYS.productsList(dbType));
    }

    return { data, source: dbType };
  },

  async deleteProduct(id: string, dbType: DbType = 'pg'): Promise<DeleteResult> {
    const success = dbType === 'pg'
      ? await productPgRepository.delete(parseInt(id, 10))
      : await productMongoRepository.delete(id);

    if (success) {
      // Invalidate both item cache and list cache
      await cacheService.delete(CACHE_KEYS.productDetail(dbType, id));
      await cacheService.delete(CACHE_KEYS.productsList(dbType));
    }

    return { success, source: dbType };
  },
};
