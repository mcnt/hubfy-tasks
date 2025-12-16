import { jest } from '@jest/globals'

// Mock Prisma
jest.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    task: {
      findMany: jest.fn(),
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}))

// Mock JWT
jest.mock('@/lib/jwt', () => ({
  generateToken: jest.fn((payload) => `mock-token-${payload.userId}`),
  verifyToken: jest.fn((token) => {
    if (token === 'mock-token-1') {
      return { userId: 1, email: 'test@example.com' }
    }
    throw new Error('Invalid token')
  }),
}))

// Mock bcrypt
jest.mock('@/lib/bcrypt', () => ({
  hashPassword: jest.fn((password) => `hashed-${password}`),
  comparePassword: jest.fn((password, hash) => {
    return hash === `hashed-${password}`
  }),
}))
