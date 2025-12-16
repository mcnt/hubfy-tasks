import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/jwt'
import { TaskRequest } from '@/types/task'
import { z } from 'zod'

const statusSchema = z.preprocess(
  (val) => {
    if (typeof val !== 'string') return val
    return val.toUpperCase().replace(/-/g, '_')
  },
  z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED'])
)

const taskUpdateSchema = z.object({
  title: z.string().min(1, 'Title is required').optional(),
  description: z.string().optional(),
  status: statusSchema.optional()
})

async function getUserFromToken(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const headerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null
  const cookieToken = request.cookies.get('token')?.value

  const token = headerToken || cookieToken
  if (!token) return null
  try {
    const payload = verifyToken(token)
    return payload
  } catch {
    return null
  }
}

async function getTaskById(id: string, userId: number) {
  return prisma.task.findFirst({
    where: {
      id: parseInt(id),
      userId
    }
  })
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const user = await getUserFromToken(request)
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const existingTask = await getTaskById(id, user.userId)
    if (!existingTask) {
      return NextResponse.json(
        { error: 'Task not found' },
        { status: 404 }
      )
    }

    const body: TaskRequest = await request.json()
    
    const validation = taskUpdateSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.issues },
        { status: 400 }
      )
    }

    const task = await prisma.task.update({
      where: { id: parseInt(id) },
      data: validation.data
    })

    return NextResponse.json(task)
  } catch (error) {
    console.error('Update task error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const user = await getUserFromToken(request)
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const existingTask = await getTaskById(id, user.userId)
    if (!existingTask) {
      return NextResponse.json(
        { error: 'Task not found' },
        { status: 404 }
      )
    }

    await prisma.task.delete({
      where: { id: parseInt(id) }
    })

    return NextResponse.json({ message: 'Task deleted successfully' })
  } catch (error) {
    console.error('Delete task error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
