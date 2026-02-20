const mockCache: Record<string, string> = {};

export const redis = {
  status: 'ready',
  connect: jest.fn().mockResolvedValue(undefined),
  on: jest.fn(),
  disconnect: jest.fn().mockResolvedValue(undefined),
  get: jest.fn().mockImplementation((key: string) => Promise.resolve(mockCache[key] || null)),
  set: jest.fn().mockImplementation((key: string, value: string) => {
    mockCache[key] = value;
    return Promise.resolve('OK');
  }),
  setex: jest.fn().mockImplementation((key: string, _ttl: number, value: string) => {
    mockCache[key] = value;
    return Promise.resolve('OK');
  }),
  del: jest.fn().mockImplementation((...keys: string[]) => {
    keys.forEach(key => delete mockCache[key]);
    return Promise.resolve(keys.length);
  }),
  keys: jest.fn().mockImplementation((pattern: string) => {
    const regex = new RegExp(pattern.replace(/\*/g, '.*'));
    return Promise.resolve(Object.keys(mockCache).filter(key => regex.test(key)));
  }),
};

export type RedisStatus = 'connected' | 'disconnected';

export function getRedisStatus(): RedisStatus {
  return 'connected';
}

export function clearMockCache(): void {
  Object.keys(mockCache).forEach(key => delete mockCache[key]);
}
