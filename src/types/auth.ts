export interface RegisterRequest {
  name: string
  email: string
  password: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface AuthResponse {
  message: string
  user?: {
    id: number
    name: string
    email: string
  }
  token?: string
}

export interface User {
  id: number
  name: string
  email: string
  createdAt: Date
}
