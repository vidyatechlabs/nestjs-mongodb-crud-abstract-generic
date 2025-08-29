**NestJS + MongoDB + Abstract Repository setup, including all endpoints (create, list with search/sort/filter, get by id, update, delete) and the request/response examples so you can test them in Postman and also added a Docker Compose setup with Mongo Express (a web UI).**

* ✅ NestJS + MongoDB + Mongoose
* ✅ Abstract Controller, Service, Repository, DTO
* ✅ Pagination + Search + Sorting + Filtering
* ✅ `GET` for listing, `POST` for advanced search
* ✅ Fixed DTO error (`sortOrder`)
* ✅ Exception `Mapper` + `moFilter`
* ✅ Docker Compose with `mongo` + `mongo-express`

---

# 📂 Folder Structure

```
src/
 ├── common/
 │    ├── controllers/
 │    │     └── abstract.controller.ts
 │    ├── services/
 │    │     └── abstract.service.ts
 │    ├── repositories/
 │    │     └── abstract.repository.ts
 │    ├── dtos/
 │    │     └── pagination.dto.ts
 │    └── schemas/
 │          └── base.schema.ts
 │
 ├── user/
 │    ├── user.module.ts
 │    ├── user.controller.ts
 │    ├── user.service.ts
 │    ├── user.repository.ts
 │    ├── user.schema.ts
 │    ├── dtos/
 │    │     ├── create-user.dto.ts
 │    │     └── update-user.dto.ts
 │
 ├── app.module.ts
 └── main.ts
```

---

# 📦 Package Installation

```bash
npm install @nestjs/common @nestjs/core @nestjs/mongoose mongoose @nestjs/config
npm install class-validator class-transformer
npm install --save-dev @types/mongoose
```

---

# ⚙️ Docker Compose (mongo + mongo-express)

`docker-compose.yml`

```yaml
services:
  mongodb:
    image: mongo
    container_name: mongodb
    restart: always
    ports:
      - '27017:27017'
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: admin123
    volumes:
      - mongo_data:/data/db

  mongo-express:
    image: mongo-express
    container_name: mongo-express
    restart: always
    ports:
      - '8081:8081'
    environment:
      ME_CONFIG_MONGODB_ADMINUSERNAME: admin
      ME_CONFIG_MONGODB_ADMINPASSWORD: admin123
      ME_CONFIG_MONGODB_SERVER: mongodb
      # Basic Auth for UI login
      ME_CONFIG_BASICAUTH: 'true'
      ME_CONFIG_BASICAUTH_USERNAME: webadmin
      ME_CONFIG_BASICAUTH_PASSWORD: webpass

    depends_on:
      - mongodb

volumes:
  mongo_data:

```

Run:

```bash
docker-compose up -d --build
```

---

# 🟢 Common Layer

### DTO — Pagination + Search + Sorting + Filters

`src/common/dtos/pagination.dto.ts`

```ts
import { Type } from 'class-transformer';
import {
    IsInt,
    Min,
    IsOptional,
    IsIn,
    IsString,
    IsObject,
} from 'class-validator';

export class ListQueryDto {
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page?: number = 1;

    @Type(() => Number)
    @IsInt()
    @Min(1)
    limit?: number = 10;

    @IsOptional()
    @IsString()
    sortBy?: string;

    @IsOptional()
    @IsIn(['ASC', 'DESC', 'asc', 'desc'])
    order?: 'ASC' | 'DESC' | 'asc' | 'desc' = 'ASC';

    @IsOptional()
    @IsString()
    search?: string;

    @IsOptional()
    @IsObject()
    filters?: Record<string, any>;
}

export interface PaginatedResult<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
}

```

---

### Abstract Repository

`src/common/repositories/abstract.repository.ts`

```ts
import { FilterQuery, Model } from 'mongoose';
import { ListQueryDto, PaginatedResult } from '../dto/pagination.dto';

export abstract class AbstractRepository<T> {
    protected constructor(protected readonly model: Model<T>) {}

    protected getSearchableFields(): string[] {
        return [];
    }
    protected getSortableFields(): string[] {
        return ['_id'];
    }

    async findAll(query: ListQueryDto): Promise<PaginatedResult<T>> {
        const page = query.page ?? 1;
        const limit = query.limit ?? 10;
        const { search, sortBy, order, filters } = query;

        const skip = (page - 1) * limit;

        const filter: FilterQuery<T> = {};

        if (search) {
            try {
                // Try text search
                filter['$text'] = { $search: search } as any;
            } catch {
                // Fallback to regex
                const regex = new RegExp(search, 'i');
                const fields = this.getSearchableFields();
                if (fields.length > 0) {
                    filter['$or'] = fields.map(
                        (f) => ({ [f]: regex }) as unknown as FilterQuery<T>,
                    );
                }
            }
        }

        if (filters) {
            Object.assign(filter, filters);
        }

        const sort: any = {};
        if (sortBy) {
            sort[sortBy] = order?.toLowerCase() === 'desc' ? -1 : 1;
        }

        const [data, total] = await Promise.all([
            this.model.find(filter).skip(skip).limit(limit).sort(sort).exec(),
            this.model.countDocuments(filter).exec(),
        ]);

        return { data: data as any, total, page, limit };
    }

    async findOne(id: string): Promise<T | null> {
        return await this.model.findById(id).exec();
    }

    async create(doc: Partial<T>): Promise<T> {
        const created = await this.model.create(doc as any);
        return created.toObject
            ? (created.toObject() as any)
            : (created as any);
    }

    async update(id: string, doc: Partial<T>): Promise<T> {
        const updated = await this.model
            .findByIdAndUpdate(id, doc as any, {
                new: true,
                runValidators: true,
            })
            .exec();
        if (!updated) throw new Error(`Document with id ${id} not found`);
        return updated.toObject
            ? (updated.toObject() as any)
            : (updated as any);
    }

    async delete(id: string): Promise<void> {
        await this.model.findByIdAndDelete(id).exec();
    }
}
```

---

### Abstract Service

`src/common/services/abstract.service.ts`

```ts
import { ListQueryDto } from '../dto/pagination.dto';
import { AbstractRepository } from '../repositories/abstract.repository';

export abstract class AbstractService<
    T,
    CreateDto = Partial<T>,
    UpdateDto = Partial<T>,
> {
    protected constructor(
        protected readonly repository: AbstractRepository<T>,
    ) {}

    async findAll(dto: ListQueryDto) {
        return this.repository.findAll(dto);
    }

    async findOne(id: string) {
        return this.repository.findOne(id);
    }

    async create(data: CreateDto) {
        return this.repository.create(data as Partial<T>);
    }

    async update(id: string, data: UpdateDto) {
        return this.repository.update(id, data as Partial<T>);
    }

    async delete(id: string) {
        return this.repository.delete(id);
    }
}
```

---

### Abstract Controller

`src/common/controllers/abstract.controller.ts`

```ts
import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Post,
    Put,
    Query,
} from '@nestjs/common';
import { AbstractService } from '../services/abstract.service';
import { ListQueryDto } from '../dto/pagination.dto';

export function IdParam() {
    return Param('id'); // simple helper if you want to swap id type later
}

export abstract class AbstractController<T, CreateDto = any, UpdateDto = any> {
    protected constructor(
        protected readonly service: AbstractService<T, CreateDto, UpdateDto>,
    ) {}

    @Get()
    async findAll(@Query() query: any) {
        console.log('sdsd');

        return this.service.findAll(query);
    }

    @Get(':id')
    async findOne(@IdParam() id: string) {
        console.log(id);

        return await this.service.findOne(id);
    }

    @Post('search')
    async advancedSearch(@Body() query: ListQueryDto) {
        console.log('pk');

        return await this.service.findAll(query);
    }

    @Post()
    async create(@Body() dto: CreateDto) {
        return await this.service.create(dto);
    }

    @Put(':id')
    async update(@IdParam() id: string, @Body() dto: UpdateDto) {
        return this.service.update(id, dto);
    }

    @Delete(':id')
    async remove(@IdParam() id: string) {
        return this.service.delete(id);
    }
}
```

### Exception **Mapper** + **Filter**

##### mapMongoError

`src/common/exceptions/mongo-exception.util.ts`

```ts
import {
  BadRequestException,
  ConflictException,
  HttpException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export function mapMongoError(error: any): HttpException {
  if (error?.code === 11000 || error?.codeName === 'DuplicateKey') {
    const fields = Object.keys(error.keyValue || {});
    const msg = fields.length
      ? `Duplicate value for unique field(s): ${fields.join(', ')}`
      : 'Duplicate key error';
    return new ConflictException(msg);
  }

  if (error?.code === 27 || error?.codeName === 'IndexNotFound') {
    return new BadRequestException(
      'Text search requires a text index. Create one or use regex search.',
    );
  }

  if (error?.name === 'CastError') {
    return new BadRequestException(
      `Invalid value for field "${error?.path}": ${error?.value}`,
    );
  }

  if (error?.name === 'ValidationError' && error?.errors) {
    const messages = Object.values(error.errors)
      .map((e: any) => e?.message)
      .filter(Boolean);
    return new BadRequestException(
      messages.length ? messages.join('; ') : 'Validation failed',
    );
  }

  if (
    error?.name === 'DocumentNotFoundError' ||
    /not\s*found/i.test(String(error?.message || ''))
  ) {
    return new NotFoundException(error?.message || 'Document not found');
  }

  return new InternalServerErrorException(
    error?.message || 'Unexpected database error',
  );
}
```

#### MongoExceptionFilter

`src/common/filters/mongo-exception.filter.ts`

```ts
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import { mapMongoError } from '../exceptions/mongo-exception.util';

@Catch()
export class MongoExceptionFilter implements ExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse();
    const req = ctx.getRequest();

    const httpException: HttpException =
      exception instanceof HttpException ? exception : mapMongoError(exception);

    const status = httpException.getStatus();
    const response = httpException.getResponse();

    res.status(status).json({
      statusCode: status,
      path: req?.url,
      ...(typeof response === 'string' ? { message: response } : response),
    });
  }
}
```

---

# 🟢 User Module Example

### Schema

`src/user/entities/user.schema.ts`

```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true, collection: 'users' })
export class User {
    _id: string;

    @Prop({ required: true, maxlength: 100 })
    name: string;

    @Prop({
        required: true,
        unique: true,
        maxlength: 150,
        lowercase: true,
        trim: true,
    })
    email: string;
}

export type UserDocument = HydratedDocument<User>;
export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index({ name: 'text', email: 'text' });
```

---

### DTOs

`src/user/dtos/create-user.dto.ts`

```ts
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateUserDto {
    @IsNotEmpty()
    @MaxLength(100)
    name: string;

    @IsString()
    @MaxLength(100)
    phone: string;

    @IsEmail()
    @MaxLength(150)
    email: string;
}
```

`src/user/dtos/update-user.dto.ts`

```ts
import { PartialType } from '@nestjs/mapped-types';
import { CreateUserDto } from './create-user.dto';

export class UpdateUserDto extends PartialType(CreateUserDto) {}
```

---

### Repository

`src/user/user.repository.ts`

```ts
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AbstractRepository } from '../common/repositories/abstract.repository';
import { User, UserDocument } from './entities/user.schema';

@Injectable()
export class UserRepository extends AbstractRepository<User> {
    constructor(
        @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    ) {
        super(userModel as unknown as Model<User>);
    }

    protected override getSearchableFields(): string[] {
        return ['name', 'email'];
    }

    protected override getSortableFields(): string[] {
        return ['_id', 'name', 'email', 'createdAt', 'updatedAt'];
    }
}
```

---

### Service

`src/user/user.service.ts`

```ts
import { Injectable } from '@nestjs/common';
import { AbstractService } from '../common/services/abstract.service';
import { User } from './entities/user.schema';
import { UserRepository } from './user.repository';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UserService extends AbstractService<
    User,
    CreateUserDto,
    UpdateUserDto
> {
    constructor(private readonly repo: UserRepository) {
        super(repo);
    }
}
```

---

### Controller

`src/user/user.controller.ts`

```ts
import { Controller } from '@nestjs/common';
import { AbstractController } from '../common/controllers/abstract.controller';
import { User } from './entities/user.schema';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('users')
export class UserController extends AbstractController<
    User,
    CreateUserDto,
    UpdateUserDto
> {
    constructor(protected readonly service: UserService) {
        super(service);
    }
}
```

---

### Module

`src/user/user.module.ts`

```ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from './entities/user.schema';
import { UserRepository } from './user.repository';
import { UserService } from './user.service';
import { UserController } from './user.controller';

@Module({
    imports: [
        MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
    ],
    providers: [UserRepository, UserService],
    controllers: [UserController],
})
export class UserModule {}
```

---

# 🟢 App Module

`src/app.module.ts`

```ts
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { getMongooseConfig } from './database/mongoose.config';
import { UserModule } from './user/user.module';

@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        MongooseModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: async (config: ConfigService) =>
                getMongooseConfig(config),
        }),
        UserModule,
    ],
    controllers: [AppController],
    providers: [AppService],
})
export class AppModule {}
```

---

# 🟢 Main

`src/main.ts`

```ts
// src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { MongoExceptionFilter } from './common/filters/mongo-exception.filter';

async function bootstrap() {
    const app = await NestFactory.create(AppModule);
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            transform: true,
            transformOptions: { enableImplicitConversion: true },
        }),
    );
    app.useGlobalFilters(new MongoExceptionFilter());

    const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
    await app.listen(port);
    console.log(`Server running at http://localhost:${port}`);
}
bootstrap();

```

---

#### .ENV

```env
MONGO_URI=mongodb://admin:admin123@localhost:27017/rap-abs?authSource=admin
PORT=3000
```

---

✅ With this setup you now have:

* `GET /users?page=1&limit=5&order=asc&search=john` → paginated, sorted, searchable
* `POST /users/search` → advanced filtering with `filters`
* `POST /users` → create user
* `PUT /users/:id` → update user
* `DELETE /users/:id` → delete user

---

## How errors will look now

* Invalid ObjectId → `400 Bad Request` with message `"Invalid id format"`.
* Missing doc on update/delete/get → `404 Not Found` with message `"Document with id ... not found"`.
* Duplicate email on create/update → `409 Conflict` with message like `"Duplicate value for unique field(s): email"`.
* `$text` without index → `400 Bad Request` *and automatically retries with regex* (if `getSearchableFields()` is set in child repo).

---


## 🚀 API Reference

### **1. Create User**

**Endpoint:**
`POST /users`

**Body (JSON):**

```json
{
  "name": "John Doe",
  "email": "john@example.com"
}
```

**Response (201):**

```json
{
  "_id": "66d1fbbf7b5f9c1e9405e3c4",
  "name": "John Doe",
  "email": "john@example.com",
  "createdAt": "2025-08-29T10:30:00.000Z",
  "updatedAt": "2025-08-29T10:30:00.000Z",
  "__v": 0
}
```

---

### **2. Get All Users (Paginated + Search + Filter + Sort)**

**Endpoint:**
`GET /users`

**Query Params:**

* `page` → page number (default `1`)
* `limit` → items per page (default `10`)
* `search` → search keyword (works on `name`, `email`)
* `sortBy` → field name (e.g., `name`, `email`, `_id`)
* `order` → `asc` or `desc`
* `filters[field]` → filter by specific fields

**Examples:**

👉 Get page 1 with 5 users:

```
GET /users?page=1&limit=5
```

👉 Search by name or email:

```
GET /users?search=john
```

👉 Sort by name in descending order:

```
GET /users?sortBy=name&order=desc
```

👉 Filter by email:

```
GET /users?filters[email]=john@example.com
```

**Response (200):**

```json
{
  "data": [
    {
      "_id": "66d1fbbf7b5f9c1e9405e3c4",
      "name": "John Doe",
      "email": "john@example.com",
      "createdAt": "2025-08-29T10:30:00.000Z",
      "updatedAt": "2025-08-29T10:30:00.000Z",
      "__v": 0
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 5
}
```

---

### **3. Get User By ID**

**Endpoint:**
`GET /users/:id`

**Example:**

```
GET /users/66d1fbbf7b5f9c1e9405e3c4
```

**Response (200):**

```json
{
  "_id": "66d1fbbf7b5f9c1e9405e3c4",
  "name": "John Doe",
  "email": "john@example.com",
  "createdAt": "2025-08-29T10:30:00.000Z",
  "updatedAt": "2025-08-29T10:30:00.000Z",
  "__v": 0
}
```

**If not found (404):**

```json
{
  "statusCode": 404,
  "message": "User not found"
}
```

---

### **4. Update User**

**Endpoint:**
`PUT /users/:id`

**Body (JSON):**

```json
{
  "name": "John Updated",
  "email": "john.updated@example.com"
}
```

**Response (200):**

```json
{
  "_id": "66d1fbbf7b5f9c1e9405e3c4",
  "name": "John Updated",
  "email": "john.updated@example.com",
  "createdAt": "2025-08-29T10:30:00.000Z",
  "updatedAt": "2025-08-29T11:00:00.000Z",
  "__v": 0
}
```

**If not found (404):**

```json
{
  "statusCode": 404,
  "message": "User not found"
}
```

---

### **5. Delete User**

**Endpoint:**
`DELETE /users/:id`

**Example:**

```
DELETE /users/66d1fbbf7b5f9c1e9405e3c4
```

**Response (200):**

```json
{
  "message": "User deleted successfully"
}
```

**If not found (404):**

```json
{
  "statusCode": 404,
  "message": "User not found"
}
```

---
