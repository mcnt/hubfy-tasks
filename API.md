# Hubfy Tasks API

## Visão geral

API de autenticação e gerenciamento de tarefas.

## Base URL

```text
http://localhost:3000/api
```

## Autenticação

O projeto suporta **2 formas de autenticação**:

1. **Cookie HttpOnly (padrão do app)**
   - Após `POST /api/auth/login`, o servidor retorna `Set-Cookie: token=...; HttpOnly; Path=/; SameSite=Lax`.
   - No frontend, as requisições usam `credentials: 'include'`.

2. **Bearer token (fallback)**

```text
Authorization: Bearer <jwt>
```

Endpoints protegidos aceitam cookie **ou** header.

## Endpoints

### Rotas de autenticação

#### POST /api/auth/register

Cria uma conta de usuário.

**Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Regras de validação:**
- `name`: obrigatório
- `email`: obrigatório e válido
- `password`: obrigatório, mínimo 8 caracteres

**Resposta 201:**
```json
{
  "message": "User created",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

**Error Responses:**
- `400` - Validation failed
  ```json
  {
    "error": "Validation failed",
    "details": [
      {
        "code": "too_small",
        "minimum": 8,
        "type": "string",
        "inclusive": true,
        "message": "Password must be at least 8 characters long",
        "path": ["password"]
      }
    ]
  }
  ```
- `409` - Email already registered
  ```json
  {
    "error": "Email already registered"
  }
  ```
- `500` - Internal server error

#### POST /api/auth/login

Autentica o usuário.

**Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Regras de validação:**
- `email`: obrigatório e válido
- `password`: obrigatório

**Resposta 200:**
```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

Além do JSON, a resposta define o cookie:

```text
Set-Cookie: token=<jwt>; Path=/; Max-Age=...; HttpOnly; SameSite=Lax
```

#### POST /api/auth/logout

Remove o cookie de sessão.

**Resposta 200:**

```json
{ "message": "Logged out" }
```

**Error Responses:**
- `400` - Validation failed
- `401` - Invalid credentials
- `500` - Internal server error

### Rotas de tarefas

Todas as rotas de tarefas exigem autenticação (cookie HttpOnly ou Bearer token).

#### GET /api/tasks

Lista todas as tarefas do usuário autenticado.

**Headers (opcional):**

```text
Authorization: Bearer <token>
```

**Success Response (200):**
```json
[
  {
    "id": 1,
    "userId": 1,
    "title": "Sample Task",
    "description": "Task description",
    "status": "PENDING",
    "createdAt": "2023-12-01T10:00:00.000Z",
    "updatedAt": "2023-12-01T10:00:00.000Z"
  }
]
```

**Error Responses:**
- `401` - Unauthorized (missing or invalid token)
- `500` - Internal server error

#### POST /api/tasks

Cria uma nova tarefa.

**Headers:**

```text
Content-Type: application/json
```

**Request Body:**
```json
{
  "title": "New Task",
  "description": "Task description",
  "status": "PENDING"
}
```

**Validation Rules:**
- `title`: Required string
- `description`: Optional string
- `status`: Opcional. Aceita `PENDING | IN_PROGRESS | COMPLETED`.

**Success Response (201):**
```json
{
  "id": 2,
  "userId": 1,
  "title": "New Task",
  "description": "Task description",
  "status": "PENDING",
  "createdAt": "2023-12-01T11:00:00.000Z",
  "updatedAt": "2023-12-01T11:00:00.000Z"
}
```

**Error Responses:**
- `400` - Validation failed
- `401` - Unauthorized
- `500` - Internal server error

#### PUT /api/tasks/[id]

Atualiza uma tarefa existente (o usuário deve ser o dono).

**Headers:**

```text
Content-Type: application/json
```

Header opcional (se não usar cookie):

```text
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "title": "Updated Task",
  "description": "Updated description",
  "status": "COMPLETED"
}
```

**Regras de validação:**
- `title`: opcional
- `description`: opcional
- `status`: opcional. Aceita `PENDING | IN_PROGRESS | COMPLETED`.

**Success Response (200):**
```json
{
  "id": 1,
  "userId": 1,
  "title": "Updated Task",
  "description": "Updated description",
  "status": "COMPLETED",
  "createdAt": "2023-12-01T10:00:00.000Z",
  "updatedAt": "2023-12-01T12:00:00.000Z"
}
```

**Error Responses:**
- `400` - Validation failed
- `401` - Unauthorized
- `404` - Task not found or user doesn't own task
- `500` - Internal server error

#### DELETE /api/tasks/[id]

Delete an existing task (user must own the task).

**Headers:**
```
Authorization: Bearer <token>
```

**Success Response (200):**
```json
{
  "message": "Task deleted successfully"
}
```

**Error Responses:**
- `401` - Unauthorized
- `404` - Task not found or user doesn't own task
- `500` - Internal server error

## Status Codes

| Status | Description |
|---------|-------------|
| 200 | OK - Request successful |
| 201 | Created - Resource created successfully |
| 400 | Bad Request - Validation failed |
| 401 | Unauthorized - Missing or invalid token |
| 404 | Not Found - Resource not found |
| 409 | Conflict - Resource already exists |
| 500 | Internal Server Error - Server error |

## Error Response Format

All error responses follow this format:

```json
{
  "error": "Error message",
  "details": [] // Optional, for validation errors
}
```

## Data Models

### User
```json
{
  "id": "number",
  "name": "string",
  "email": "string",
  "createdAt": "string (ISO 8601)"
}
```

### Task
```json
{
  "id": "number",
  "userId": "number",
  "title": "string",
  "description": "string | null",
  "status": "PENDING | IN_PROGRESS | COMPLETED",
  "createdAt": "string (ISO 8601)",
  "updatedAt": "string (ISO 8601)"
}
```

## Security Notes

- JWT tokens expire after 7 days (configurable)
- Passwords are hashed using bcrypt with 12 salt rounds
- All user data is isolated - users can only access their own tasks
- Input validation on all endpoints prevents injection attacks
- CORS protection enabled by Next.js defaults

## Rate Limiting

Currently no rate limiting is implemented. Consider implementing rate limiting for production use.

## Testing

The API includes comprehensive tests covering:
- Authentication flows
- Task CRUD operations
- Data isolation between users
- Error handling
- Input validation

Run tests with:
```bash
npm test
npm run test:coverage
```
