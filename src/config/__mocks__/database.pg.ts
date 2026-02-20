let mockProducts: Array<{
  id: number;
  name: string;
  description?: string;
  price: number;
  stock: number;
  category?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}> = [];

let nextId = 1;

const mockRepository = {
  find: jest.fn().mockImplementation(() => Promise.resolve([...mockProducts].reverse())),
  findOneBy: jest.fn().mockImplementation(({ id }: { id: number }) =>
    Promise.resolve(mockProducts.find(p => p.id === id) || null)
  ),
  create: jest.fn().mockImplementation((data: Partial<typeof mockProducts[0]>) => ({
    ...data,
    id: nextId,
    isActive: data.isActive ?? true,
    createdAt: new Date(),
    updatedAt: new Date(),
  })),
  save: jest.fn().mockImplementation((product: typeof mockProducts[0]) => {
    const existing = mockProducts.find(p => p.id === product.id);
    if (existing) {
      Object.assign(existing, product, { updatedAt: new Date() });
      return Promise.resolve(existing);
    }
    product.id = nextId++;
    mockProducts.push(product);
    return Promise.resolve(product);
  }),
  delete: jest.fn().mockImplementation((id: number) => {
    const index = mockProducts.findIndex(p => p.id === id);
    if (index !== -1) {
      mockProducts.splice(index, 1);
      return Promise.resolve({ affected: 1 });
    }
    return Promise.resolve({ affected: 0 });
  }),
};

export const AppDataSource = {
  isInitialized: true,
  initialize: jest.fn().mockResolvedValue(undefined),
  getRepository: jest.fn().mockReturnValue(mockRepository),
};

export async function connectPostgres(): Promise<void> {
  return Promise.resolve();
}

export function resetMockProducts(): void {
  mockProducts = [];
  nextId = 1;
}
