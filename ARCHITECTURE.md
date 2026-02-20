# Backend API - Documentación de Arquitectura

## Resumen Ejecutivo

API REST desarrollada con **Node.js + TypeScript** que implementa un sistema de gestión de productos y autenticación de usuarios. La arquitectura sigue principios de **Clean Architecture** y patrones de diseño empresariales, demostrando competencias en:

- Arquitectura de software escalable
- Manejo de múltiples bases de datos (PostgreSQL + MongoDB)
- Caché distribuido con Redis
- Autenticación JWT
- Testing automatizado
- Containerización con Docker

---

## Stack Tecnológico

| Categoría | Tecnología | Versión | Propósito |
|-----------|------------|---------|-----------|
| Runtime | Node.js | >= 20 | Entorno de ejecución |
| Lenguaje | TypeScript | 5.x | Tipado estático, mejor DX |
| Framework | Express.js | 5.x | Framework web minimalista |
| ORM SQL | TypeORM | 0.3.x | Mapeo objeto-relacional para PostgreSQL |
| ODM NoSQL | Mongoose | 9.x | Modelado de datos para MongoDB |
| Cache | ioredis | 5.x | Cliente Redis de alto rendimiento |
| Validación | Zod | 4.x | Validación de esquemas con inferencia de tipos |
| Auth | JWT | - | Autenticación stateless |
| Testing | Jest + Supertest | - | Unit & Integration testing |
| Containers | Docker Compose | - | Orquestación de servicios |

---

## Arquitectura del Sistema

### Diagrama de Capas

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (HTTP)                            │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                      ROUTES LAYER                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │  /products  │  │   /users    │  │        /health          │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                    MIDDLEWARE LAYER                             │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │    Auth     │  │  Validator  │  │     Error Handler       │  │
│  │ (JWT Check) │  │   (Zod)     │  │                         │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                     SERVICE LAYER                               │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │
│  │ ProductService  │  │   AuthService   │  │  CacheService   │  │
│  │                 │  │                 │  │                 │  │
│  │ - CRUD Logic    │  │ - Register      │  │ - Get/Set/Del   │  │
│  │ - Cache Logic   │  │ - Login         │  │ - TTL Control   │  │
│  │ - DB Selection  │  │ - JWT Gen/Ver   │  │ - Invalidation  │  │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                   REPOSITORY LAYER                              │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                    Products                               │   │
│  │  ┌─────────────────────┐  ┌─────────────────────────┐    │   │
│  │  │  product.pg.repo    │  │  product.mongo.repo     │    │   │
│  │  │  (TypeORM)          │  │  (Mongoose)             │    │   │
│  │  └─────────────────────┘  └─────────────────────────┘    │   │
│  └──────────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                     Users                                 │   │
│  │  ┌─────────────────────┐                                  │   │
│  │  │   user.pg.repo      │                                  │   │
│  │  │   (TypeORM)         │                                  │   │
│  │  └─────────────────────┘                                  │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                    DATA LAYER                                   │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │ PostgreSQL  │  │  MongoDB    │  │         Redis           │  │
│  │   (SQL)     │  │  (NoSQL)    │  │        (Cache)          │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Estructura del Proyecto

```
src/
├── app.ts                 # Configuración de Express (middlewares, routes)
├── server.ts              # Entry point - inicialización de conexiones
├── config/
│   ├── database.pg.ts     # Configuración TypeORM (PostgreSQL)
│   ├── database.mongo.ts  # Configuración Mongoose (MongoDB)
│   ├── redis.ts           # Configuración ioredis
│   ├── env.ts             # Validación de variables de entorno con Zod
│   └── __mocks__/         # Mocks para testing
├── models/
│   ├── Product.entity.ts  # Entidad TypeORM (PostgreSQL)
│   ├── Product.schema.ts  # Schema Mongoose (MongoDB)
│   └── User.entity.ts     # Entidad de usuario (PostgreSQL)
├── repositories/
│   ├── product.pg.repository.ts    # Acceso a datos PostgreSQL
│   ├── product.mongo.repository.ts # Acceso a datos MongoDB
│   └── user.pg.repository.ts       # Acceso a datos de usuarios
├── services/
│   ├── product.service.ts # Lógica de negocio de productos
│   ├── auth.service.ts    # Lógica de autenticación
│   └── cache.service.ts   # Abstracción de caché Redis
├── routes/
│   ├── index.ts           # Router principal + health check
│   ├── products.routes.ts # Endpoints de productos
│   └── users.routes.ts    # Endpoints de autenticación
├── middlewares/
│   ├── auth.middleware.ts # Verificación de JWT
│   └── errorHandler.ts    # Manejo centralizado de errores
├── validators/
│   ├── product.validator.ts # Schemas Zod para productos
│   └── user.validator.ts    # Schemas Zod para usuarios
└── types/
    └── express.d.ts       # Extensión de tipos de Express

tests/
├── health.test.ts         # Tests del endpoint de salud
├── products.test.ts       # Tests CRUD de productos
└── users.test.ts          # Tests de autenticación
```

---

## Patrones de Diseño Implementados

### 1. Repository Pattern
Abstrae el acceso a datos, permitiendo cambiar la fuente de datos sin afectar la lógica de negocio.

```typescript
// Interfaz implícita del repositorio
export const productPgRepository = {
  findAll(): Promise<Product[]>,
  findById(id: number): Promise<Product | null>,
  create(data: CreateProductInput): Promise<Product>,
  update(id: number, data: UpdateProductInput): Promise<Product | null>,
  delete(id: number): Promise<boolean>,
};
```

**Beneficios:**
- Desacoplamiento entre capas
- Facilita testing con mocks
- Permite múltiples implementaciones (PostgreSQL, MongoDB)

### 2. Service Layer Pattern
Encapsula la lógica de negocio, coordinando entre repositorios y servicios auxiliares.

```typescript
// El servicio coordina caché + base de datos
async getAllProducts(dbType: DbType): Promise<GetAllResult> {
  // 1. Verificar caché
  const cached = await cacheService.get(cacheKey);
  if (cached) return { data: cached, cached: true };

  // 2. Obtener de BD
  const data = await repository.findAll();

  // 3. Guardar en caché
  await cacheService.set(cacheKey, data, TTL);

  return { data, cached: false };
}
```

### 3. Cache-Aside Pattern
Implementación de caché con invalidación en escrituras.

```
READ:  Client → Cache → (miss) → Database → Cache → Client
WRITE: Client → Database → Invalidate Cache
```

**Configuración de TTL:**
- Lista de productos: 5 minutos
- Detalle de producto: 10 minutos

### 4. Strategy Pattern (implícito)
Selección dinámica de base de datos mediante query parameter.

```typescript
// GET /products?db=pg   → PostgreSQL
// GET /products?db=mongo → MongoDB
const dbType = parseDbQuery(req); // 'pg' | 'mongo'
```

---

## API Endpoints

### Health Check
```
GET /health
```
Respuesta:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "services": {
    "postgres": "connected",
    "mongo": "connected",
    "redis": "connected"
  }
}
```

### Productos (CRUD)

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| GET | `/products` | Listar productos | No |
| GET | `/products/:id` | Obtener producto | No |
| POST | `/products` | Crear producto | No |
| PUT | `/products/:id` | Actualizar producto | No |
| DELETE | `/products/:id` | Eliminar producto | No |

**Query Parameters:**
- `db`: Selección de base de datos (`pg` | `mongo`, default: `pg`)

**Request Body (POST/PUT):**
```json
{
  "name": "Product Name",      // required, string
  "price": 99.99,              // required, number > 0
  "stock": 10,                 // required, integer >= 0
  "description": "...",        // optional, string
  "category": "electronics"    // optional, string
}
```

### Usuarios (Autenticación)

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| POST | `/users/register` | Registrar usuario | No |
| POST | `/users/login` | Iniciar sesión | No |
| GET | `/users/me` | Obtener perfil | **JWT** |

**Register Request:**
```json
{
  "email": "user@example.com",
  "password": "minimo8chars",
  "name": "John Doe"
}
```

**Login Response:**
```json
{
  "user": {
    "id": 1,
    "email": "user@example.com",
    "name": "John Doe"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Autenticación:**
```
Authorization: Bearer <token>
```

---

## Flujo de Autenticación JWT

```
┌──────────┐         ┌──────────┐         ┌──────────┐
│  Client  │         │   API    │         │    DB    │
└────┬─────┘         └────┬─────┘         └────┬─────┘
     │                    │                    │
     │ POST /users/login  │                    │
     │ {email, password}  │                    │
     │───────────────────>│                    │
     │                    │  Find user by email│
     │                    │───────────────────>│
     │                    │<───────────────────│
     │                    │                    │
     │                    │ Verify password    │
     │                    │ (bcrypt.compare)   │
     │                    │                    │
     │                    │ Generate JWT       │
     │                    │ (jwt.sign)         │
     │                    │                    │
     │ {user, token}      │                    │
     │<───────────────────│                    │
     │                    │                    │
     │ GET /users/me      │                    │
     │ Authorization:     │                    │
     │ Bearer <token>     │                    │
     │───────────────────>│                    │
     │                    │ Verify JWT         │
     │                    │ (jwt.verify)       │
     │                    │                    │
     │                    │ Find user by ID    │
     │                    │───────────────────>│
     │                    │<───────────────────│
     │ {user profile}     │                    │
     │<───────────────────│                    │
```

---

## Validación con Zod

Todas las entradas son validadas con Zod, proporcionando:
- Tipado TypeScript automático
- Mensajes de error descriptivos
- Transformación de datos

```typescript
// Ejemplo de schema
export const registerSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(2).max(100),
});

// Inferencia de tipos
export type RegisterInput = z.infer<typeof registerSchema>;
```

---

## Testing

### Estrategia de Testing

```
┌─────────────────────────────────────────────────────┐
│                 Integration Tests                    │
│  (Supertest + Express App con mocks de DB/Cache)    │
└─────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────┐
│                    Unit Tests                        │
│     (Services, Validators con dependencias mock)    │
└─────────────────────────────────────────────────────┘
```

### Cobertura de Tests

| Módulo | Tests | Estado |
|--------|-------|--------|
| Health | 3 | ✅ |
| Products | 21 | ✅ |
| Users | 13 | ✅ |
| **Total** | **37** | ✅ |

### Ejecutar Tests

```bash
npm test              # Ejecutar todos los tests
npm run test:watch    # Modo watch
```

---

## Configuración de Entorno

### Variables de Entorno (.env)

```bash
# Server
PORT=3000
NODE_ENV=development

# PostgreSQL
PG_HOST=localhost
PG_PORT=5433
PG_USER=admin
PG_PASSWORD=secret
PG_DATABASE=assessment_db

# MongoDB
MONGO_URI=mongodb://localhost:27017/assessment_db

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=your-super-secret-key-min-32-characters
JWT_EXPIRES_IN=7d
```

### Docker Services

```bash
docker compose up -d    # Levantar PostgreSQL, MongoDB, Redis
docker compose down     # Detener servicios
docker compose logs -f  # Ver logs
```

---

## Decisiones Técnicas

### ¿Por qué múltiples bases de datos?
- **PostgreSQL**: Datos relacionales, transacciones ACID, integridad referencial
- **MongoDB**: Flexibilidad de esquema, escalabilidad horizontal, datos no estructurados
- **Demostración**: Capacidad de trabajar con diferentes paradigmas de persistencia

### ¿Por qué Redis para caché?
- Alto rendimiento (operaciones en memoria)
- Soporte para TTL nativo
- Ampliamente usado en producción
- Reduce carga en bases de datos principales

### ¿Por qué JWT para autenticación?
- Stateless: No requiere almacenamiento de sesión en servidor
- Escalable: Funciona en arquitecturas distribuidas
- Portable: El token contiene la información necesaria

### ¿Por qué Zod para validación?
- Integración nativa con TypeScript
- Inferencia de tipos automática
- API declarativa y composable
- Mejor que class-validator para este caso de uso

---

## Mejoras Futuras (Roadmap)

- [ ] Refresh tokens para renovación de sesión
- [ ] Rate limiting por IP/usuario
- [ ] Paginación y filtros en listados
- [ ] Soft delete para productos
- [ ] Roles y permisos (RBAC)
- [ ] Logs estructurados (Winston/Pino)
- [ ] Métricas (Prometheus)
- [ ] API Documentation (Swagger/OpenAPI)
- [ ] CI/CD pipeline
- [ ] Kubernetes deployment

---

## Comandos de Desarrollo

```bash
# Instalación
npm install

# Desarrollo
npm run dev           # Hot reload con ts-node-dev

# Producción
npm run build         # Compilar TypeScript
npm start             # Ejecutar build

# Testing
npm test              # Ejecutar tests
npm run test:watch    # Modo watch

# Docker
docker compose up -d  # Iniciar servicios
docker compose down   # Detener servicios
```

---

## Autor

Desarrollado como prueba técnica de backend, demostrando competencias en:
- Diseño de APIs REST
- Arquitectura de software
- Manejo de bases de datos SQL y NoSQL
- Implementación de caché
- Autenticación y seguridad
- Testing automatizado
- Containerización
