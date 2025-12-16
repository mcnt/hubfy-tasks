import { NextRequest } from 'next/server'
import { GET, POST } from '@/app/api/tasks/route'
import { PUT, DELETE } from '@/app/api/tasks/[id]/route'
import { prisma } from '@/lib/prisma'

// Mock the modules
jest.mock('@/lib/prisma')

const mockPrisma = prisma as jest.Mocked<typeof prisma>

describe('Tasks API', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  const createMockRequest = (method: string, url: string, body?: any, token?: string) => {
    const headers = new Headers()
    if (token) {
      headers.set('authorization', `Bearer ${token}`)
    }
    if (body) {
      headers.set('content-type', 'application/json')
    }

    return new NextRequest(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    })
  }

  describe('GET /api/tasks', () => {
    it('should return user tasks with valid token', async () => {
      const mockTasks = [
        {
          id: 1,
          userId: 1,
          title: 'Test Task',
          description: 'Test Description',
          status: 'pending',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ]

      mockPrisma.task.findMany.mockResolvedValue(mockTasks)

      const request = createMockRequest('GET', 'http://localhost/api/tasks', undefined, 'mock-token-1')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toHaveLength(1)
      expect(data[0]).toMatchObject({
        id: 1,
        userId: 1,
        title: 'Test Task',
        description: 'Test Description',
        status: 'pending'
      })
      expect(typeof data[0].createdAt).toBe('string')
      expect(typeof data[0].updatedAt).toBe('string')
      expect(mockPrisma.task.findMany).toHaveBeenCalledWith({
        where: { userId: 1 },
        orderBy: { createdAt: 'desc' }
      })
    })

    it('should return 401 without token', async () => {
      const request = createMockRequest('GET', 'http://localhost/api/tasks')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })

    it('should return 401 with invalid token', async () => {
      const request = createMockRequest('GET', 'http://localhost/api/tasks', undefined, 'invalid-token')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })
  })

  describe('POST /api/tasks', () => {
    it('should create a new task with valid token', async () => {
      const taskData = {
        title: 'New Task',
        description: 'Task Description',
        status: 'pending'
      }

      const mockCreatedTask = {
        id: 1,
        userId: 1,
        ...taskData,
        createdAt: new Date(),
        updatedAt: new Date()
      }

      mockPrisma.task.create.mockResolvedValue(mockCreatedTask)

      const request = createMockRequest('POST', 'http://localhost/api/tasks', taskData, 'mock-token-1')
      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(201)
      expect(data).toMatchObject({
        id: 1,
        userId: 1,
        title: taskData.title,
        description: taskData.description,
        status: 'pending'
      })
      expect(typeof data.createdAt).toBe('string')
      expect(typeof data.updatedAt).toBe('string')
      expect(mockPrisma.task.create).toHaveBeenCalledWith({
        data: {
          ...taskData,
          status: 'PENDING',
          userId: 1
        }
      })
    })

    it('should return 401 without token', async () => {
      const taskData = {
        title: 'New Task',
        description: 'Task Description',
        status: 'pending'
      }

      const request = createMockRequest('POST', 'http://localhost/api/tasks', taskData)
      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })

    it('should return error for invalid task data', async () => {
      const invalidTaskData = {
        title: '',
        status: 'invalid-status'
      }

      const request = createMockRequest('POST', 'http://localhost/api/tasks', invalidTaskData, 'mock-token-1')
      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Validation failed')
    })
  })

  describe('PUT /api/tasks/[id]', () => {
    it('should update a task with valid token', async () => {
      const taskId = '1'
      const updateData = {
        title: 'Updated Task',
        status: 'completed'
      }

      const mockExistingTask = {
        id: 1,
        userId: 1,
        title: 'Original Task',
        description: 'Original Description',
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date()
      }

      const mockUpdatedTask = {
        ...mockExistingTask,
        ...updateData,
        updatedAt: new Date()
      }

      mockPrisma.task.findFirst.mockResolvedValue(mockExistingTask)
      mockPrisma.task.update.mockResolvedValue(mockUpdatedTask)

      const request = createMockRequest('PUT', `http://localhost/api/tasks/${taskId}`, updateData, 'mock-token-1')
      const response = await PUT(request, { params: Promise.resolve({ id: taskId }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toMatchObject({
        id: 1,
        userId: 1,
        title: updateData.title,
        description: mockExistingTask.description,
        status: updateData.status
      })
      expect(mockPrisma.task.findFirst).toHaveBeenCalledWith({
        where: { id: 1, userId: 1 }
      })
      expect(mockPrisma.task.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          ...updateData,
          status: 'COMPLETED'
        }
      })
    })

    it('should return 404 for non-existent task', async () => {
      const taskId = '999'
      const updateData = {
        title: 'Updated Task'
      }

      mockPrisma.task.findFirst.mockResolvedValue(null)

      const request = createMockRequest('PUT', `http://localhost/api/tasks/${taskId}`, updateData, 'mock-token-1')
      const response = await PUT(request, { params: Promise.resolve({ id: taskId }) })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('Task not found')
    })

    it('should return 401 without token', async () => {
      const taskId = '1'
      const updateData = {
        title: 'Updated Task'
      }

      const request = createMockRequest('PUT', `http://localhost/api/tasks/${taskId}`, updateData)
      const response = await PUT(request, { params: Promise.resolve({ id: taskId }) })
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })
  })

  describe('DELETE /api/tasks/[id]', () => {
    it('should delete a task with valid token', async () => {
      const taskId = '1'

      const mockExistingTask = {
        id: 1,
        userId: 1,
        title: 'Task to Delete',
        description: 'Description',
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date()
      }

      mockPrisma.task.findFirst.mockResolvedValue(mockExistingTask)
      mockPrisma.task.delete.mockResolvedValue(mockExistingTask)

      const request = createMockRequest('DELETE', `http://localhost/api/tasks/${taskId}`, undefined, 'mock-token-1')
      const response = await DELETE(request, { params: Promise.resolve({ id: taskId }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.message).toBe('Task deleted successfully')
      expect(mockPrisma.task.findFirst).toHaveBeenCalledWith({
        where: { id: 1, userId: 1 }
      })
      expect(mockPrisma.task.delete).toHaveBeenCalledWith({
        where: { id: 1 }
      })
    })

    it('should return 404 for non-existent task', async () => {
      const taskId = '999'

      mockPrisma.task.findFirst.mockResolvedValue(null)

      const request = createMockRequest('DELETE', `http://localhost/api/tasks/${taskId}`, undefined, 'mock-token-1')
      const response = await DELETE(request, { params: Promise.resolve({ id: taskId }) })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('Task not found')
    })

    it('should return 401 without token', async () => {
      const taskId = '1'

      const request = createMockRequest('DELETE', `http://localhost/api/tasks/${taskId}`)
      const response = await DELETE(request, { params: Promise.resolve({ id: taskId }) })
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })
  })

  describe('Data isolation between users', () => {
    it('should prevent user from accessing other users tasks', async () => {
      const taskId = '1'

      mockPrisma.task.findFirst.mockResolvedValue(null)

      const request = createMockRequest('PUT', `http://localhost/api/tasks/${taskId}`, { title: 'Updated' }, 'mock-token-1')
      const response = await PUT(request, { params: Promise.resolve({ id: taskId }) })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('Task not found')
    })

    it('should only return tasks belonging to the authenticated user', async () => {
      const mockTasks = [
        {
          id: 1,
          userId: 1,
          title: 'User 1 Task',
          description: 'Description',
          status: 'pending',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ]

      mockPrisma.task.findMany.mockResolvedValue(mockTasks)

      const request = createMockRequest('GET', 'http://localhost/api/tasks', undefined, 'mock-token-1')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(mockPrisma.task.findMany).toHaveBeenCalledWith({
        where: { userId: 1 },
        orderBy: { createdAt: 'desc' }
      })
    })
  })
})
