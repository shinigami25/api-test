import { AppDataSource } from '../config/database.pg';
import { Product } from '../models/Product.entity';

const getRepository = () => AppDataSource.getRepository(Product);

export interface CreateProductData {
  name: string;
  description?: string;
  price: number;
  stock: number;
  category?: string;
  isActive?: boolean;
}

export interface UpdateProductData {
  name?: string;
  description?: string;
  price?: number;
  stock?: number;
  category?: string;
  isActive?: boolean;
}

export const productPgRepository = {
  async findAll(): Promise<Product[]> {
    return getRepository().find({
      order: { createdAt: 'DESC' },
    });
  },

  async findById(id: number): Promise<Product | null> {
    return getRepository().findOneBy({ id });
  },

  async create(data: CreateProductData): Promise<Product> {
    const product = getRepository().create(data);
    return getRepository().save(product);
  },

  async update(id: number, data: UpdateProductData): Promise<Product | null> {
    const product = await getRepository().findOneBy({ id });
    if (!product) return null;

    Object.assign(product, data);
    return getRepository().save(product);
  },

  async delete(id: number): Promise<boolean> {
    const result = await getRepository().delete(id);
    return (result.affected ?? 0) > 0;
  },
};
