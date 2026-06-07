# Playwright API Testing Framework Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a maintainable Playwright API testing framework in TypeScript for DummyJSON with layered clients, fixtures, validators, reusable data, reports, and CI.

**Architecture:** The framework separates test intent from HTTP details. Tests use fixture-injected API clients; clients wrap DummyJSON endpoints; validators centralize status and shape assertions; data and helpers stay side-effect free. The initial implementation intentionally avoids token file caching/global setup because DummyJSON auth is fast and the extra state is not needed for a stable learning framework.

**Tech Stack:** Node.js, TypeScript, `@playwright/test`, `dotenv`, GitHub Actions.

---

## Source Review

Reviewed source files:

- `learning-plan.md`: despite the name, this file contains the most complete build prompt v2 with BaseClient, path aliases, validators, fixtures, test cases, scripts, CI, migration guide, and anti-patterns.
- `plan.md`: this is the clearest high-level implementation plan and has good risk notes, but it is not detailed enough for direct execution.
- `prompt.md`: despite the name, this file is a 6-week learning plan. It is useful for sequencing concepts, not as the direct implementation source.

Decisions for final plan:

- Keep: layered architecture, BaseClient, strict TypeScript, path aliases, fixture-injected clients, validator layer, test data JSON, tags, README, CI.
- Keep: DummyJSON limitation that mutations are simulated and must not be verified via later GET.
- Drop from first implementation: global setup with saved token file. It is useful later, but it adds auth state management before the core framework is proven.
- Add: exact implementation order, verification after each phase, and one source-of-truth plan.

---

## Explanation Requirements

This project is both an implementation task and a learning task. Every implementation task must include a clear Vietnamese explanation before moving to the next task.

All explanations must be written in Vietnamese. Code, commands, file names, function names, API endpoints, and technical keywords can remain in English when that is clearer.

For each created or modified file, the implementer must explain:

- What the file is responsible for.
- Why this file exists instead of putting the logic somewhere else.
- Which files or layers this file depends on.
- Which files or layers depend on this file.
- How data flows through this file during a real test.
- What tradeoff or limitation exists in this design.

For each test suite, the implementer must explain:

- What behavior the suite covers.
- Why each important assertion exists.
- Which assertions are stable for DummyJSON and which could be brittle against a public API.
- Why mutation tests assert response shape/reflected data instead of persistence.

For each verification checkpoint, the implementer must explain:

- What command was run.
- What the command proves.
- What a failure at this checkpoint usually means.

Minimum explanation format after each task:

```text
Giải thích Task N:
- Trách nhiệm của phần vừa làm:
- Vì sao thiết kế như vậy:
- Quan hệ với các layer/file khác:
- Luồng dữ liệu khi test chạy:
- Kết quả verify:
- Rủi ro hoặc giới hạn:
```

Do not skip these explanations. The final framework should be runnable, but the learner should also understand why each layer exists and how the pieces work together.

Explanation depth requirement:

- Explain code line-by-line for new concepts such as fixtures, `APIRequestContext`, validators, path aliases, and `BaseClient`.
- Explain by block for simple repetitive code such as CRUD client methods.
- Use concrete examples from this framework. For example: explain how `tests/carts/carts.spec.ts` calls `cartsClient.getById(1)`, how that reaches `api/carts.client.ts`, how Playwright sends the request, and how `validate.carts.single()` checks the response.
- When a design decision prevents an anti-pattern, state the anti-pattern explicitly. Example: tests should not call `request.get('/carts/1')` directly because that would bypass the client layer and duplicate endpoint knowledge.
- When an assertion exists, explain the intent. Example: checking `totalQuantity` against the sum of product quantities verifies cart consistency, not just response shape.
- When a test avoids a check, explain why. Example: mutation tests do not verify persistence because DummyJSON only simulates writes.

---

## File Structure

Create or modify these files:

- Create: `package.json` - npm metadata and scripts.
- Create: `tsconfig.json` - strict TypeScript config and path aliases.
- Create: `.env.example` - documented environment variables.
- Create: `.gitignore` - excludes dependencies, secrets, reports, generated output.
- Create: `playwright.config.ts` - Playwright API test configuration.
- Create: `api/base.client.ts` - shared URL/query builder.
- Create: `api/auth.client.ts` - auth endpoints.
- Create: `api/products.client.ts` - products endpoints.
- Create: `api/users.client.ts` - users endpoints.
- Create: `api/carts.client.ts` - carts endpoints.
- Create: `api/todos.client.ts` - todos endpoints.
- Create: `types/api.types.ts` - DummyJSON request/response contracts.
- Create: `validators/response.validator.ts` - common response validation.
- Create: `fixtures/api.fixture.ts` - fixture-injected API clients.
- Create: `utils/helpers.ts` - pure reusable helper functions.
- Create: `data/auth.json` - auth scenario data.
- Create: `data/products.json` - product scenario data.
- Create: `data/users.json` - user scenario data.
- Create: `data/carts.json` - cart scenario data.
- Create: `data/todos.json` - todo scenario data.
- Create: `tests/auth/auth.spec.ts` - auth tests.
- Create: `tests/products/get-products.spec.ts` - product read tests.
- Create: `tests/products/mutate-products.spec.ts` - product mutation tests.
- Create: `tests/users/users.spec.ts` - user tests.
- Create: `tests/carts/carts.spec.ts` - cart tests.
- Create: `tests/todos/todos.spec.ts` - todo tests.
- Create: `.github/workflows/api-tests.yml` - CI pipeline.
- Create: `README.md` - usage and extension guide.

---

## Task 1: Project Foundation

**Files:**

- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.env.example`
- Create: `.gitignore`
- Create: `playwright.config.ts`

- [ ] **Step 1: Initialize package metadata**

Run:

```bash
npm init -y
```

Expected: `package.json` exists.

- [ ] **Step 2: Install dependencies**

Run:

```bash
npm install -D @playwright/test typescript dotenv
```

Expected: `node_modules/` and `package-lock.json` are created.

- [ ] **Step 3: Replace `package.json` scripts**

Use this final script block:

```json
{
  "scripts": {
    "test": "playwright test",
    "test:smoke": "playwright test --grep @smoke",
    "test:regression": "playwright test --grep @regression",
    "test:security": "playwright test --grep @security",
    "test:auth": "playwright test tests/auth/",
    "test:products": "playwright test tests/products/",
    "test:users": "playwright test tests/users/",
    "test:carts": "playwright test tests/carts/",
    "test:todos": "playwright test tests/todos/",
    "test:ci": "playwright test",
    "test:debug": "playwright test --workers=1 --debug",
    "report": "playwright show-report reports/html",
    "typecheck": "tsc --noEmit"
  }
}
```

Do not add `cross-env` in the first implementation. GitHub Actions can set `CI=true` through the environment.

- [ ] **Step 4: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "strict": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "moduleResolution": "node",
    "types": ["node", "@playwright/test"],
    "outDir": "./dist",
    "rootDir": "./",
    "baseUrl": ".",
    "paths": {
      "@api/*": ["api/*"],
      "@fixtures/*": ["fixtures/*"],
      "@types-local/*": ["types/*"],
      "@validators/*": ["validators/*"],
      "@utils/*": ["utils/*"],
      "@data/*": ["data/*"]
    }
  },
  "include": ["**/*.ts", "**/*.json"],
  "exclude": ["node_modules", "dist", "reports", "test-results"]
}
```

- [ ] **Step 5: Create `.env.example`**

```env
BASE_URL=https://dummyjson.com
AUTH_USERNAME=emilys
AUTH_PASSWORD=emilyspass
DEFAULT_TIMEOUT=30000
ASSERTION_TIMEOUT=10000
```

- [ ] **Step 6: Create `.gitignore`**

```gitignore
node_modules/
dist/
.env
reports/
playwright-report/
test-results/
*.log
```

- [ ] **Step 7: Create `playwright.config.ts`**

```typescript
import { defineConfig } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config();

export default defineConfig({
  testDir: './tests',
  timeout: Number(process.env.DEFAULT_TIMEOUT) || 30_000,
  expect: {
    timeout: Number(process.env.ASSERTION_TIMEOUT) || 10_000,
  },
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/html', open: 'never' }],
    ['json', { outputFile: 'reports/results.json' }],
  ],
  use: {
    baseURL: process.env.BASE_URL || 'https://dummyjson.com',
    extraHTTPHeaders: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    trace: 'on-first-retry',
  },
});
```

- [ ] **Step 8: Verify config parses**

Run:

```bash
npm run typecheck
```

Expected: it may fail until files exist if TypeScript cannot find Node types. If it fails with missing Node types, install:

```bash
npm install -D @types/node
```

Then rerun:

```bash
npm run typecheck
```

Expected after adding Node types: no TypeScript syntax/config errors.

- [ ] **Step 9: Commit foundation**

```bash
git add package.json package-lock.json tsconfig.json .env.example .gitignore playwright.config.ts
git commit -m "chore: setup playwright api test project"
```

If this directory is not a git repository yet, skip the commit and continue.

---

## Task 2: Types and Test Data

**Files:**

- Create: `types/api.types.ts`
- Create: `data/auth.json`
- Create: `data/products.json`
- Create: `data/users.json`
- Create: `data/carts.json`
- Create: `data/todos.json`

- [ ] **Step 1: Create `types/api.types.ts`**

```typescript
export interface PaginationParams {
  limit?: number;
  skip?: number;
  select?: string;
  sortBy?: string;
  order?: 'asc' | 'desc';
  delay?: number;
}

export interface ErrorResponse {
  message: string;
}

export interface DeletedResponse {
  id: number;
  isDeleted: boolean;
  deletedOn: string;
}

export interface LoginPayload {
  username: string;
  password: string;
  expiresInMins?: number;
}

export interface AuthResponse {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  gender: string;
  image: string;
  accessToken: string;
  refreshToken: string;
}

export interface Product {
  id: number;
  title: string;
  description: string;
  price: number;
  discountPercentage: number;
  rating: number;
  stock: number;
  brand?: string;
  category: string;
  thumbnail: string;
  images: string[];
}

export interface ProductsPage {
  products: Product[];
  total: number;
  skip: number;
  limit: number;
}

export interface CreateProductPayload {
  title: string;
  description?: string;
  price?: number;
  category?: string;
  stock?: number;
}

export type UpdateProductPayload = Partial<CreateProductPayload>;

export interface UserHair {
  color: string;
  type: string;
}

export interface UserAddress {
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
}

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  phone: string;
  image: string;
  age: number;
  gender: string;
  hair?: UserHair;
  address?: UserAddress;
}

export interface UsersPage {
  users: User[];
  total: number;
  skip: number;
  limit: number;
}

export interface CartProduct {
  id: number;
  title: string;
  price: number;
  quantity: number;
  total: number;
  discountPercentage: number;
  discountedTotal: number;
  thumbnail?: string;
}

export interface Cart {
  id: number;
  products: CartProduct[];
  total: number;
  discountedTotal: number;
  userId: number;
  totalProducts: number;
  totalQuantity: number;
}

export interface CartsPage {
  carts: Cart[];
  total: number;
  skip: number;
  limit: number;
}

export interface CreateCartPayload {
  userId: number;
  products: Array<{
    id: number;
    quantity: number;
  }>;
}

export interface UpdateCartPayload {
  merge?: boolean;
  products: Array<{
    id: number;
    quantity: number;
  }>;
}

export interface Todo {
  id: number;
  todo: string;
  completed: boolean;
  userId: number;
}

export interface TodosPage {
  todos: Todo[];
  total: number;
  skip: number;
  limit: number;
}

export interface CreateTodoPayload {
  todo: string;
  completed: boolean;
  userId: number;
}

export type UpdateTodoPayload = Partial<CreateTodoPayload>;
```

- [ ] **Step 2: Create `data/auth.json`**

```json
{
  "validUser": {
    "username": "emilys",
    "password": "emilyspass"
  },
  "invalidUser": {
    "username": "wrong-user",
    "password": "wrong-password"
  }
}
```

- [ ] **Step 3: Create `data/products.json`**

```json
{
  "knownIds": {
    "exists": [1, 2, 3],
    "notExists": [999999]
  },
  "searchTerms": {
    "hasResults": ["phone"],
    "noResults": ["zzzz-no-product"]
  },
  "categories": {
    "valid": ["smartphones"],
    "invalid": ["nonexistent-category-xyz"]
  },
  "validCreate": {
    "full": {
      "title": "Automation Test Product",
      "description": "Created by Playwright API test",
      "price": 199,
      "category": "smartphones"
    },
    "minimal": {
      "title": "Minimal Automation Product"
    }
  },
  "validUpdate": {
    "title": "Updated Automation Product",
    "price": 299,
    "category": "laptops"
  },
  "validPatch": {
    "price": 555
  }
}
```

- [ ] **Step 4: Create `data/users.json`**

```json
{
  "knownIds": {
    "exists": [1, 5],
    "notExists": [999999]
  },
  "searchTerms": {
    "hasResults": ["John"]
  },
  "filterExamples": [
    {
      "key": "hair.color",
      "value": "Black"
    }
  ]
}
```

- [ ] **Step 5: Create `data/carts.json`**

```json
{
  "knownIds": {
    "exists": [1],
    "notExists": [999999]
  },
  "knownUserIds": {
    "exists": [1]
  },
  "validCreate": {
    "userId": 1,
    "products": [
      {
        "id": 1,
        "quantity": 2
      },
      {
        "id": 5,
        "quantity": 1
      }
    ]
  },
  "validUpdate": {
    "merge": true,
    "products": [
      {
        "id": 1,
        "quantity": 1
      }
    ]
  }
}
```

- [ ] **Step 6: Create `data/todos.json`**

```json
{
  "knownIds": {
    "exists": [1],
    "notExists": [999999]
  },
  "validCreate": {
    "todo": "Learn Playwright API testing",
    "completed": false,
    "userId": 1
  },
  "validUpdate": {
    "completed": true
  }
}
```

- [ ] **Step 7: Verify JSON imports**

Run:

```bash
npm run typecheck
```

Expected: no JSON module errors.

- [ ] **Step 8: Commit types and data**

```bash
git add types data
git commit -m "chore: add api contracts and test data"
```

---

## Task 3: API Client Layer

**Files:**

- Create: `api/base.client.ts`
- Create: `api/auth.client.ts`
- Create: `api/products.client.ts`
- Create: `api/users.client.ts`
- Create: `api/carts.client.ts`
- Create: `api/todos.client.ts`

- [ ] **Step 1: Create `api/base.client.ts`**

```typescript
import { APIRequestContext } from '@playwright/test';
import { PaginationParams } from '@types-local/api.types';

export abstract class BaseClient {
  constructor(protected readonly request: APIRequestContext) {}

  protected buildUrl(path: string, params: PaginationParams = {}): string {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        query.set(key, String(value));
      }
    });

    const queryString = query.toString();
    return queryString ? `${path}?${queryString}` : path;
  }
}
```

- [ ] **Step 2: Create `api/auth.client.ts`**

```typescript
import { AuthResponse } from '@types-local/api.types';
import { BaseClient } from './base.client';

export class AuthClient extends BaseClient {
  login(username: string, password: string, expiresInMins = 30) {
    return this.request.post('/auth/login', {
      data: { username, password, expiresInMins },
    });
  }

  getMe(accessToken: string) {
    return this.request.get('/auth/me', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
  }

  refreshToken(refreshToken: string, expiresInMins = 30) {
    return this.request.post('/auth/refresh', {
      data: { refreshToken, expiresInMins },
    });
  }

  async getAccessToken(username: string, password: string): Promise<string> {
    const response = await this.login(username, password);
    const body = (await response.json()) as AuthResponse;
    return body.accessToken;
  }
}
```

- [ ] **Step 3: Create resource clients**

Create each resource client with the final code below.

```typescript
// api/products.client.ts
import { CreateProductPayload, PaginationParams, UpdateProductPayload } from '@types-local/api.types';
import { BaseClient } from './base.client';

export class ProductsClient extends BaseClient {
  getAll(params: PaginationParams = {}) {
    return this.request.get(this.buildUrl('/products', params));
  }

  getById(id: number) {
    return this.request.get(`/products/${id}`);
  }

  search(query: string, params: PaginationParams = {}) {
    const searchParams = new URLSearchParams({ q: query });
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.set(key, String(value));
      }
    });
    return this.request.get(`/products/search?${searchParams.toString()}`);
  }

  getCategories() {
    return this.request.get('/products/categories');
  }

  getCategoryList() {
    return this.request.get('/products/category-list');
  }

  getByCategory(category: string, params: PaginationParams = {}) {
    return this.request.get(this.buildUrl(`/products/category/${encodeURIComponent(category)}`, params));
  }

  create(payload: CreateProductPayload) {
    return this.request.post('/products/add', { data: payload });
  }

  update(id: number, payload: UpdateProductPayload) {
    return this.request.put(`/products/${id}`, { data: payload });
  }

  patch(id: number, payload: UpdateProductPayload) {
    return this.request.patch(`/products/${id}`, { data: payload });
  }

  delete(id: number) {
    return this.request.delete(`/products/${id}`);
  }
}
```

```typescript
// api/users.client.ts
import { PaginationParams } from '@types-local/api.types';
import { BaseClient } from './base.client';

export class UsersClient extends BaseClient {
  getAll(params: PaginationParams = {}) {
    return this.request.get(this.buildUrl('/users', params));
  }

  getById(id: number) {
    return this.request.get(`/users/${id}`);
  }

  search(query: string) {
    return this.request.get(`/users/search?q=${encodeURIComponent(query)}`);
  }

  filterBy(key: string, value: string) {
    return this.request.get(`/users/filter?key=${encodeURIComponent(key)}&value=${encodeURIComponent(value)}`);
  }

  getCartsByUserId(userId: number) {
    return this.request.get(`/users/${userId}/carts`);
  }

  getTodosByUserId(userId: number) {
    return this.request.get(`/users/${userId}/todos`);
  }
}
```

```typescript
// api/carts.client.ts
import { CreateCartPayload, PaginationParams, UpdateCartPayload } from '@types-local/api.types';
import { BaseClient } from './base.client';

export class CartsClient extends BaseClient {
  getAll(params: PaginationParams = {}) {
    return this.request.get(this.buildUrl('/carts', params));
  }

  getById(id: number) {
    return this.request.get(`/carts/${id}`);
  }

  getByUserId(userId: number) {
    return this.request.get(`/carts/user/${userId}`);
  }

  create(payload: CreateCartPayload) {
    return this.request.post('/carts/add', { data: payload });
  }

  update(id: number, payload: UpdateCartPayload) {
    return this.request.put(`/carts/${id}`, { data: payload });
  }

  delete(id: number) {
    return this.request.delete(`/carts/${id}`);
  }
}
```

```typescript
// api/todos.client.ts
import { CreateTodoPayload, PaginationParams, UpdateTodoPayload } from '@types-local/api.types';
import { BaseClient } from './base.client';

export class TodosClient extends BaseClient {
  getAll(params: PaginationParams = {}) {
    return this.request.get(this.buildUrl('/todos', params));
  }

  getById(id: number) {
    return this.request.get(`/todos/${id}`);
  }

  getRandom(count?: number) {
    return this.request.get(count ? `/todos/random/${count}` : '/todos/random');
  }

  getByUserId(userId: number) {
    return this.request.get(`/todos/user/${userId}`);
  }

  create(payload: CreateTodoPayload) {
    return this.request.post('/todos/add', { data: payload });
  }

  update(id: number, payload: UpdateTodoPayload) {
    return this.request.put(`/todos/${id}`, { data: payload });
  }

  delete(id: number) {
    return this.request.delete(`/todos/${id}`);
  }
}
```

- [ ] **Step 4: Verify clients compile**

Run:

```bash
npm run typecheck
```

Expected: no TypeScript errors.

- [ ] **Step 5: Commit clients**

```bash
git add api
git commit -m "feat: add dummyjson api clients"
```

---

## Task 4: Validators, Fixtures, and Helpers

**Files:**

- Create: `validators/response.validator.ts`
- Create: `fixtures/api.fixture.ts`
- Create: `utils/helpers.ts`

- [ ] **Step 1: Create `utils/helpers.ts`**

```typescript
export function generateUniqueName(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function isIsoDate(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}

export function checkSorted<T extends Record<string, unknown>>(
  items: T[],
  key: keyof T,
  order: 'asc' | 'desc' = 'asc'
): { sorted: boolean; violationAt?: number; values: unknown[] } {
  const values = items.map((item) => item[key]);

  for (let index = 1; index < values.length; index += 1) {
    const previous = String(values[index - 1]).toLowerCase();
    const current = String(values[index]).toLowerCase();
    const valid = order === 'asc' ? previous <= current : previous >= current;

    if (!valid) {
      return { sorted: false, violationAt: index, values };
    }
  }

  return { sorted: true, values };
}
```

- [ ] **Step 2: Create `validators/response.validator.ts`**

Implement validator object with these public methods:

```typescript
import { expect, APIResponse } from '@playwright/test';
import {
  AuthResponse,
  Cart,
  CartsPage,
  DeletedResponse,
  Product,
  ProductsPage,
  Todo,
  TodosPage,
  User,
  UsersPage,
} from '@types-local/api.types';

async function parseJson<T>(response: APIResponse): Promise<T> {
  return (await response.json()) as T;
}

function expectNumber(value: unknown, name: string) {
  expect(typeof value, `${name} should be a number`).toBe('number');
}

function expectString(value: unknown, name: string) {
  expect(typeof value, `${name} should be a string`).toBe('string');
}

function expectBoolean(value: unknown, name: string) {
  expect(typeof value, `${name} should be a boolean`).toBe('boolean');
}

function productShape(product: Product, label = 'product') {
  expectNumber(product.id, `${label}.id`);
  expectString(product.title, `${label}.title`);
  expectNumber(product.price, `${label}.price`);
  expectString(product.category, `${label}.category`);
}

function userShape(user: User, label = 'user') {
  expectNumber(user.id, `${label}.id`);
  expectString(user.firstName, `${label}.firstName`);
  expectString(user.lastName, `${label}.lastName`);
  expectString(user.email, `${label}.email`);
}

function cartShape(cart: Cart, label = 'cart') {
  expectNumber(cart.id, `${label}.id`);
  expectNumber(cart.userId, `${label}.userId`);
  expect(cart.products, `${label}.products should be an array`).toBeInstanceOf(Array);
  expectNumber(cart.total, `${label}.total`);
  expectNumber(cart.totalQuantity, `${label}.totalQuantity`);
}

function todoShape(todo: Todo, label = 'todo') {
  expectNumber(todo.id, `${label}.id`);
  expectString(todo.todo, `${label}.todo`);
  expectBoolean(todo.completed, `${label}.completed`);
  expectNumber(todo.userId, `${label}.userId`);
}

export const validate = {
  async ok<T = Record<string, unknown>>(response: APIResponse, expectedStatus = 200): Promise<T> {
    expect(response.status(), `Expected HTTP ${expectedStatus}`).toBe(expectedStatus);
    return parseJson<T>(response);
  },

  async error(response: APIResponse, expectedStatus: number) {
    expect(response.status(), `Expected error HTTP ${expectedStatus}`).toBe(expectedStatus);
    const body = await parseJson<{ message?: string }>(response);
    expect(body.message, 'Error response should include message').toBeTruthy();
    return body;
  },

  async deleted(response: APIResponse) {
    const body = await validate.ok<DeletedResponse>(response, 200);
    expect(body.isDeleted, 'deleted response should confirm deletion').toBe(true);
    expect(body.deletedOn, 'deletedOn should exist').toBeTruthy();
    return body;
  },

  auth: {
    async login(response: APIResponse) {
      const body = await validate.ok<AuthResponse>(response, 200);
      expect(body.accessToken, 'accessToken should exist').toBeTruthy();
      expect(body.refreshToken, 'refreshToken should exist').toBeTruthy();
      return body;
    },
  },

  products: {
    shape: productShape,
    async list(response: APIResponse) {
      const body = await validate.ok<ProductsPage>(response, 200);
      expect(body.products, 'products should be an array').toBeInstanceOf(Array);
      body.products.forEach((product, index) => productShape(product, `products[${index}]`));
      return body;
    },
    async single(response: APIResponse, expectedId?: number) {
      const body = await validate.ok<Product>(response, 200);
      productShape(body);
      if (expectedId !== undefined) expect(body.id).toBe(expectedId);
      return body;
    },
    async created(response: APIResponse) {
      const body = await validate.ok<Product>(response, 201);
      expect(body.id, 'created product id should exist').toBeTruthy();
      expectString(body.title, 'created product title');
      return body;
    },
  },

  users: {
    shape: userShape,
    async list(response: APIResponse) {
      const body = await validate.ok<UsersPage>(response, 200);
      expect(body.users, 'users should be an array').toBeInstanceOf(Array);
      body.users.forEach((user, index) => userShape(user, `users[${index}]`));
      return body;
    },
    async single(response: APIResponse, expectedId?: number) {
      const body = await validate.ok<User>(response, 200);
      userShape(body);
      if (expectedId !== undefined) expect(body.id).toBe(expectedId);
      return body;
    },
  },

  carts: {
    shape: cartShape,
    async list(response: APIResponse) {
      const body = await validate.ok<CartsPage>(response, 200);
      expect(body.carts, 'carts should be an array').toBeInstanceOf(Array);
      body.carts.forEach((cart, index) => cartShape(cart, `carts[${index}]`));
      return body;
    },
    async single(response: APIResponse, expectedId?: number) {
      const body = await validate.ok<Cart>(response, 200);
      cartShape(body);
      if (expectedId !== undefined) expect(body.id).toBe(expectedId);
      return body;
    },
  },

  todos: {
    shape: todoShape,
    async list(response: APIResponse) {
      const body = await validate.ok<TodosPage>(response, 200);
      expect(body.todos, 'todos should be an array').toBeInstanceOf(Array);
      body.todos.forEach((todo, index) => todoShape(todo, `todos[${index}]`));
      return body;
    },
    async single(response: APIResponse, expectedId?: number) {
      const body = await validate.ok<Todo>(response, 200);
      todoShape(body);
      if (expectedId !== undefined) expect(body.id).toBe(expectedId);
      return body;
    },
  },
};
```

- [ ] **Step 3: Create `fixtures/api.fixture.ts`**

```typescript
import { test as base, expect } from '@playwright/test';
import { AuthClient } from '@api/auth.client';
import { CartsClient } from '@api/carts.client';
import { ProductsClient } from '@api/products.client';
import { TodosClient } from '@api/todos.client';
import { UsersClient } from '@api/users.client';

type ApiFixtures = {
  authClient: AuthClient;
  productsClient: ProductsClient;
  usersClient: UsersClient;
  cartsClient: CartsClient;
  todosClient: TodosClient;
};

export const test = base.extend<ApiFixtures>({
  authClient: async ({ request }, use) => {
    await use(new AuthClient(request));
  },
  productsClient: async ({ request }, use) => {
    await use(new ProductsClient(request));
  },
  usersClient: async ({ request }, use) => {
    await use(new UsersClient(request));
  },
  cartsClient: async ({ request }, use) => {
    await use(new CartsClient(request));
  },
  todosClient: async ({ request }, use) => {
    await use(new TodosClient(request));
  },
});

export { expect };
```

- [ ] **Step 4: Verify support layer compiles**

Run:

```bash
npm run typecheck
```

Expected: no TypeScript errors.

- [ ] **Step 5: Commit support layer**

```bash
git add validators fixtures utils
git commit -m "feat: add api fixtures validators and helpers"
```

---

## Task 5: Product and Auth Tests

**Files:**

- Create: `tests/auth/auth.spec.ts`
- Create: `tests/products/get-products.spec.ts`
- Create: `tests/products/mutate-products.spec.ts`

- [ ] **Step 1: Create auth tests**

Required test cases in `tests/auth/auth.spec.ts`:

```typescript
import { test, expect } from '@fixtures/api.fixture';
import { validate } from '@validators/response.validator';
import authData from '@data/auth.json';

test.describe('Auth API', () => {
  test('TC-AUTH-001 @smoke | valid login returns tokens', async ({ authClient }) => {
    const response = await authClient.login(authData.validUser.username, authData.validUser.password);
    const body = await validate.auth.login(response);
    expect(body.username).toBe(authData.validUser.username);
  });

  test('TC-AUTH-002 @security | invalid login returns error', async ({ authClient }) => {
    const response = await authClient.login(authData.invalidUser.username, authData.invalidUser.password);
    await validate.error(response, 400);
  });

  test('TC-AUTH-003 @smoke | get current user with access token', async ({ authClient }) => {
    const login = await validate.auth.login(
      await authClient.login(authData.validUser.username, authData.validUser.password)
    );
    const body = await validate.ok(await authClient.getMe(login.accessToken), 200);
    expect(body).not.toHaveProperty('password');
  });

  test('TC-AUTH-004 | refresh token returns new token payload', async ({ authClient }) => {
    const login = await validate.auth.login(
      await authClient.login(authData.validUser.username, authData.validUser.password)
    );
    const body = await validate.ok(await authClient.refreshToken(login.refreshToken), 200);
    expect(body).toHaveProperty('accessToken');
    expect(body).toHaveProperty('refreshToken');
  });
});
```

- [ ] **Step 2: Create product read tests**

Required cases in `tests/products/get-products.spec.ts`:

- `TC-PROD-001 @smoke | GET /products returns paginated list`
- `TC-PROD-002 | GET /products/:id returns product`
- `TC-PROD-003 | GET /products/:id not found returns 404`
- `TC-PROD-004 | pagination limit and skip work`
- `TC-PROD-005 | select returns only selected fields`
- `TC-PROD-006 | sort by price ascending`
- `TC-PROD-007 | search products`
- `TC-PROD-008 | search with no result returns empty list`
- `TC-PROD-009 | get categories`
- `TC-PROD-010 | get category list`
- `TC-PROD-011 | get products by category`

Use `productData` from `@data/products.json`, `validate.products`, and `checkSorted`.

- [ ] **Step 3: Create product mutation tests**

Required cases in `tests/products/mutate-products.spec.ts`:

- `TC-PROD-012 @smoke | POST /products/add creates simulated product`
- `TC-PROD-013 | POST with minimal title succeeds`
- `TC-PROD-014 @smoke | PUT /products/:id reflects updated fields`
- `TC-PROD-015 | PUT product not found returns 404`
- `TC-PROD-016 | PATCH /products/:id updates one field`
- `TC-PROD-017 @smoke | DELETE /products/:id returns confirmation`
- `TC-PROD-018 | DELETE product not found returns 404`

Do not add create-then-get verification because DummyJSON does not persist writes.

- [ ] **Step 4: Verify auth and product suites**

Run:

```bash
npm run typecheck
npm run test:auth
npm run test:products
```

Expected: all auth and product tests pass. If DummyJSON changes response shape, update types and validators first, not the assertions blindly.

- [ ] **Step 5: Commit first suites**

```bash
git add tests/auth tests/products
git commit -m "test: add auth and product api coverage"
```

---

## Task 6: Users, Carts, and Todos Tests

**Files:**

- Create: `tests/users/users.spec.ts`
- Create: `tests/carts/carts.spec.ts`
- Create: `tests/todos/todos.spec.ts`

- [ ] **Step 1: Create user tests**

Required cases:

- `TC-USER-001 @smoke | GET /users returns paginated list`
- `TC-USER-002 @smoke | GET /users/:id returns user`
- `TC-USER-003 | GET /users/:id not found returns 404`
- `TC-USER-004 | search by keyword returns relevant users`
- `TC-USER-005 | filter by hair color returns matching users`
- `TC-USER-006 @security | public user response does not expose password`
- `TC-USER-007 | GET /users/:id/carts returns only that user carts`
- `TC-USER-008 | GET /users/:id/todos returns only that user todos`
- `TC-USER-009 | cross-check users carts endpoint and carts user endpoint`

For cross-check, compare sorted cart IDs from both endpoints.

- [ ] **Step 2: Create cart tests**

Required cases:

- `TC-CART-001 @smoke | GET /carts returns paginated list`
- `TC-CART-002 @smoke | GET /carts/:id returns cart`
- `TC-CART-003 | GET /carts/:id not found returns 404`
- `TC-CART-004 | GET /carts/user/:id returns only user carts`
- `TC-CART-005 | cart totalQuantity matches product quantities`
- `TC-CART-006 | POST /carts/add returns simulated cart`
- `TC-CART-007 | PUT /carts/:id updates cart`
- `TC-CART-008 | DELETE /carts/:id returns confirmation`

Do not assert discount math too tightly; only check basic totals and numeric fields because public APIs can round differently.

- [ ] **Step 3: Create todo tests**

Required cases:

- `TC-TODO-001 @smoke | GET /todos returns paginated list`
- `TC-TODO-002 | GET /todos/:id returns todo`
- `TC-TODO-003 | GET /todos/:id not found returns 404`
- `TC-TODO-004 @smoke | GET /todos/random returns valid todo`
- `TC-TODO-005 | GET /todos/random/:n returns requested count`
- `TC-TODO-006 | POST /todos/add returns simulated todo`
- `TC-TODO-007 | PUT /todos/:id updates completed status`
- `TC-TODO-008 | DELETE /todos/:id returns confirmation`
- `TC-TODO-009 | completed is boolean`

For random endpoint tests, assert only shape and type, not exact ID or content.

- [ ] **Step 4: Verify remaining suites**

Run:

```bash
npm run typecheck
npm run test:users
npm run test:carts
npm run test:todos
```

Expected: all suites pass.

- [ ] **Step 5: Commit remaining suites**

```bash
git add tests/users tests/carts tests/todos
git commit -m "test: add users carts and todos api coverage"
```

---

## Task 7: CI and Documentation

**Files:**

- Create: `.github/workflows/api-tests.yml`
- Create: `README.md`

- [ ] **Step 1: Create GitHub Actions workflow**

```yaml
name: Playwright API Tests

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]
  schedule:
    - cron: '0 1 * * 1-5'

jobs:
  api-tests:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Type check
        run: npm run typecheck

      - name: Run API tests
        run: npm run test:ci
        env:
          CI: true
          BASE_URL: https://dummyjson.com
          AUTH_USERNAME: emilys
          AUTH_PASSWORD: emilyspass

      - name: Upload reports
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-api-report
          path: reports/
          retention-days: 30
```

- [ ] **Step 2: Create README sections**

`README.md` must include these exact sections:

```markdown
# Playwright API Testing Framework

## Overview

## Architecture

## Prerequisites

## Setup

## Environment Variables

## Running Tests

## Reports

## Test Tags

## Adding a New Resource

## DummyJSON Limitations

## Troubleshooting
```

Include these commands in the README:

```bash
npm install
cp .env.example .env
npm run typecheck
npm test
npm run test:smoke
npm run report
```

Include this architecture summary:

```text
tests -> fixtures -> api clients -> Playwright APIRequestContext
tests -> validators -> response assertions
tests -> data/utils -> reusable input and helper logic
```

Include this DummyJSON limitation:

```text
DummyJSON POST, PUT, PATCH, and DELETE endpoints simulate mutations. They return a response as if the operation happened, but data is not persisted. Tests must not create a record and then expect a later GET to find that record.
```

- [ ] **Step 3: Verify docs do not mention stale commands**

Run:

```bash
rg "type-check|cross-env|global-setup" README.md package.json playwright.config.ts
```

Expected: no stale references unless intentionally documented. The final script name is `typecheck`, not `type-check`.

- [ ] **Step 4: Commit docs and CI**

```bash
git add README.md .github/workflows/api-tests.yml
git commit -m "docs: add api framework guide and ci workflow"
```

---

## Task 8: Final Verification and Stabilization

**Files:**

- Modify only files required by real verification failures.

- [ ] **Step 1: Run full verification**

```bash
npm run typecheck
npm test
npm run test:smoke
```

Expected:

- `npm run typecheck` passes.
- `npm test` passes, or failures are clearly caused by DummyJSON live API changes and are documented.
- `npm run test:smoke` passes and is faster than the full suite.

- [ ] **Step 2: Inspect report**

Run:

```bash
npm run report
```

Expected: Playwright HTML report opens from `reports/html`.

- [ ] **Step 3: Audit anti-patterns**

Run:

```bash
rg "request\\.(get|post|put|patch|delete)\\(" tests
rg "https://dummyjson.com" tests api
rg "console\\.log|\\.only\\(" tests api fixtures validators
```

Expected:

- No direct `request.get/post/...` in test files.
- No hardcoded full DummyJSON URL in tests or clients.
- No committed debug logs or focused tests.

- [ ] **Step 4: Check generated files are ignored**

Run:

```bash
git status --short
```

Expected: `node_modules/`, `reports/`, `test-results/`, and `.env` are not listed.

- [ ] **Step 5: Final commit**

```bash
git add .
git commit -m "chore: stabilize playwright api framework"
```

Skip if there are no changes or if this directory is not a git repository.

---

## Definition of Done

- [ ] Framework installs with `npm install`.
- [ ] `npm run typecheck` passes.
- [ ] `npm test` passes or live API instability is documented with exact failing endpoint.
- [ ] `npm run test:smoke` passes.
- [ ] HTML and JSON reports are generated under `reports/`.
- [ ] Tests are independent and parallel-safe.
- [ ] Tests use fixture-injected clients, not raw endpoint calls.
- [ ] Mutation tests do not expect DummyJSON persistence.
- [ ] README explains setup, architecture, commands, tags, and extension path.
- [ ] CI workflow runs typecheck and tests.

---

## Future Enhancement: Auth Token Fixture

After the core framework is green, optionally add worker-scoped auth fixtures:

- Create `.auth/.gitkeep`.
- Add `.auth/*.json` to `.gitignore`.
- Add `authToken` fixture with `{ scope: 'worker' }`.
- Add `authenticatedRequest` fixture using `playwright.request.newContext`.
- Use it only for endpoints that require auth.

Do not add this before the initial framework is stable.
