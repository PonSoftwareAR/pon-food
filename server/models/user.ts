import type { ObjectId } from 'mongodb';

export type UserRole = 'admin' | 'seller';

export interface User {
  _id: ObjectId;
  username: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  sessionVersion: number;
  createdAt: Date;
  updatedAt: Date;
}
