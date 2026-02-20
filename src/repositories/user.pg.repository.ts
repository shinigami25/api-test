import { AppDataSource } from '../config/database.pg';
import { User } from '../models/User.entity';

const userRepository = AppDataSource.getRepository(User);

export const UserRepository = {
  async findByEmail(email: string): Promise<User | null> {
    return userRepository.findOne({ where: { email } });
  },

  async findById(id: number): Promise<User | null> {
    return userRepository.findOne({ where: { id } });
  },

  async create(userData: Partial<User>): Promise<User> {
    const user = userRepository.create(userData);
    return userRepository.save(user);
  },

  async update(id: number, userData: Partial<User>): Promise<User | null> {
    await userRepository.update(id, userData);
    return this.findById(id);
  },
};
