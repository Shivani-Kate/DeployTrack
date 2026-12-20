import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'deploytrack-test-secret';

let mongoServer;

export const connectTestDB = async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
};

export const clearTestDB = async () => {
  const { collections } = mongoose.connection;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
};

export const closeTestDB = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  if (mongoServer) {
    await mongoServer.stop();
  }
};

export const registerUserAndGetToken = async (userData = {}) => {
  const payload = {
    name: userData.name || 'Test Engineer',
    email: userData.email || `user_${Date.now()}_${Math.random().toString(36).slice(2)}@example.com`,
    password: userData.password || 'Password123',
  };

  const res = await request(app).post('/api/auth/register').send(payload);
  return {
    token: res.body.data.token,
    user: res.body.data.user,
    status: res.statusCode,
  };
};
