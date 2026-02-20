import { ProductModel, IProduct } from '../models/Product.schema';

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

export const productMongoRepository = {
  async findAll(): Promise<IProduct[]> {
    return ProductModel.find().sort({ createdAt: -1 });
  },

  async findById(id: string): Promise<IProduct | null> {
    return ProductModel.findById(id);
  },

  async create(data: CreateProductData): Promise<IProduct> {
    const product = new ProductModel(data);
    return product.save();
  },

  async update(id: string, data: UpdateProductData): Promise<IProduct | null> {
    return ProductModel.findByIdAndUpdate(id, data, { new: true });
  },

  async delete(id: string): Promise<boolean> {
    const result = await ProductModel.findByIdAndDelete(id);
    return result !== null;
  },
};
