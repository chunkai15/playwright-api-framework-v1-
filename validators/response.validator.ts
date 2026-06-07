/**
 * response.validator.ts — Tập trung toàn bộ logic kiểm tra HTTP responses.
 *
 * Vấn đề nếu không có file này:
 *   Mỗi test sẽ phải tự viết: check status → parse JSON → check từng field.
 *   30 tests = lặp code 30 lần. Khi API đổi 1 field → phải sửa 30 chỗ.
 *
 * Giải pháp:
 *   Viết logic đó 1 lần ở đây. Tất cả tests chỉ cần gọi validate.products.list(response)
 *   thay vì tự viết lại từ đầu.
 *
 * Export object `validate` thay vì class vì các hàm này không cần lưu trạng thái —
 * chỉ cần gọi thẳng: validate.auth.login(response), validate.error(response, 404).
 */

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

/**
 * Hàm nội bộ: parse JSON body từ response và gán kiểu dữ liệu cụ thể.
 *
 * <T> là "generic" — một cái "chỗ trống" để caller điền kiểu vào:
 *   parseJson<Product>(response)  → trả về Promise<Product>
 *   parseJson<AuthResponse>(response) → trả về Promise<AuthResponse>
 *
 * `as T` là nói với TypeScript: "tôi khẳng định body này có kiểu T".
 * TypeScript tin theo — việc kiểm tra thực tế do các hàm shape check bên dưới làm.
 */
async function parseJson<T>(response: APIResponse): Promise<T> {
  return (await response.json()) as T;
}

// ─── KIỂM TRA KIỂU DỮ LIỆU CƠ BẢN ──────────────────────────────────────────
//
// 3 hàm nhỏ này nhận thêm tham số `name` để khi test thất bại, thông báo lỗi
// rõ ràng: "product.price should be a number" thay vì chỉ "Expected string to be number".

function expectNumber(value: unknown, name: string) {
  expect(typeof value, `${name} should be a number`).toBe('number');
}

function expectString(value: unknown, name: string) {
  expect(typeof value, `${name} should be a string`).toBe('string');
}

function expectBoolean(value: unknown, name: string) {
  expect(typeof value, `${name} should be a boolean`).toBe('boolean');
}

// ─── KIỂM TRA CẤU TRÚC TỪNG LOẠI OBJECT ─────────────────────────────────────
//
// Mỗi hàm kiểm tra các field QUAN TRỌNG NHẤT của object đó.
// Không check tất cả field vì sẽ dễ bị hỏng mỗi khi API thêm field mới —
// chỉ cần đảm bảo các field cốt lõi tồn tại và đúng kiểu.
//
// Tham số `label` dùng để hiển thị vị trí lỗi rõ hơn:
//   productShape(p, 'products[2]') → lỗi sẽ hiện "products[2].price should be a number"
//   thay vì chỉ "product.price should be a number" (không biết item nào lỗi)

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

// ─── OBJECT VALIDATE CHÍNH ĐƯỢC EXPORT ───────────────────────────────────────

export const validate = {
  /**
   * Validate response thành công: kiểm tra status code và trả về body đã parse.
   *
   * Đây là hàm nền — tất cả hàm validate khác đều gọi hàm này trước.
   * <T> để caller chỉ định kiểu nhận về:
   *   validate.ok<Product>(response, 200)  → trả về Product
   *   validate.ok<AuthResponse>(response)  → trả về AuthResponse (status mặc định 200)
   */
  async ok<T = Record<string, unknown>>(response: APIResponse, expectedStatus = 200): Promise<T> {
    expect(response.status(), `Expected HTTP ${expectedStatus}`).toBe(expectedStatus);
    return parseJson<T>(response);
  },

  /**
   * Validate response lỗi: kiểm tra status code lỗi và body có field `message`.
   *
   * Khi test negative cases (login sai, ID không tồn tại...), cần verify 2 điều:
   *   1. Status code đúng — ví dụ: 404 chứ không phải 200
   *   2. Body có `message` — server phải giải thích tại sao lỗi, không được im lặng
   */
  async error(response: APIResponse, expectedStatus: number) {
    expect(response.status(), `Expected error HTTP ${expectedStatus}`).toBe(expectedStatus);
    const body = await parseJson<{ message?: string }>(response);
    expect(body.message, 'Error response should include message').toBeTruthy();
    return body;
  },

  /**
   * Validate response xóa thành công: isDeleted phải là true và deletedOn phải có giá trị.
   * Dùng chung cho tất cả DELETE endpoints (products, carts, todos) vì cùng cấu trúc.
   */
  async deleted(response: APIResponse) {
    const body = await validate.ok<DeletedResponse>(response, 200);
    expect(body.isDeleted, 'deleted response should confirm deletion').toBe(true);
    expect(body.deletedOn, 'deletedOn should exist').toBeTruthy();
    return body;
  },

  // ── AUTH ──────────────────────────────────────────────────────────────────

  auth: {
    /**
     * Validate login response: status 200 + có đủ cả accessToken và refreshToken.
     * Trả về body để test tiếp tục dùng các token đó (getMe, refreshToken...).
     */
    async login(response: APIResponse) {
      const body = await validate.ok<AuthResponse>(response, 200);
      expect(body.accessToken, 'accessToken should exist').toBeTruthy();
      expect(body.refreshToken, 'refreshToken should exist').toBeTruthy();
      return body;
    },
  },

  // ── PRODUCTS ──────────────────────────────────────────────────────────────

  products: {
    shape: productShape, // expose ra ngoài để test có thể gọi trực tiếp nếu cần

    /**
     * Validate danh sách sản phẩm: status 200 + products là mảng + từng item đúng cấu trúc.
     * forEach với index giúp error message chỉ rõ vị trí: "products[2].price should be a number".
     */
    async list(response: APIResponse) {
      const body = await validate.ok<ProductsPage>(response, 200);
      expect(body.products, 'products should be an array').toBeInstanceOf(Array);
      body.products.forEach((product, index) => productShape(product, `products[${index}]`));
      return body;
    },

    /**
     * Validate một sản phẩm đơn lẻ: status 200 + đúng cấu trúc + id khớp (nếu truyền vào).
     * expectedId là optional — nếu không truyền thì bỏ qua bước check id.
     */
    async single(response: APIResponse, expectedId?: number) {
      const body = await validate.ok<Product>(response, 200);
      productShape(body);
      if (expectedId !== undefined) expect(body.id).toBe(expectedId);
      return body;
    },

    /**
     * Validate tạo mới (POST): status phải là 201 Created (không phải 200) + có id + title.
     */
    async created(response: APIResponse) {
      const body = await validate.ok<Product>(response, 201);
      expect(body.id, 'created product id should exist').toBeTruthy();
      expectString(body.title, 'created product title');
      return body;
    },
  },

  // ── USERS ─────────────────────────────────────────────────────────────────

  users: {
    shape: userShape,

    /**
     * Validate danh sách users: status 200 + users là mảng + từng item đúng cấu trúc.
     * Cùng pattern với products.list — mỗi domain có hàm list riêng để error message
     * hiển thị đúng tên domain (users[2].email thay vì products[2].email).
     */
    async list(response: APIResponse) {
      const body = await validate.ok<UsersPage>(response, 200);
      expect(body.users, 'users should be an array').toBeInstanceOf(Array);
      body.users.forEach((user, index) => userShape(user, `users[${index}]`));
      return body;
    },

    /** Validate một user đơn lẻ: status 200 + đúng cấu trúc + id khớp (nếu truyền vào). */
    async single(response: APIResponse, expectedId?: number) {
      const body = await validate.ok<User>(response, 200);
      userShape(body);
      if (expectedId !== undefined) expect(body.id).toBe(expectedId);
      return body;
    },
  },

  // ── CARTS ─────────────────────────────────────────────────────────────────

  carts: {
    shape: cartShape,

    /**
     * Validate danh sách carts: status 200 + carts là mảng + từng item đúng cấu trúc.
     * cartShape kiểm tra thêm products (phải là mảng), total và totalQuantity.
     */
    async list(response: APIResponse) {
      const body = await validate.ok<CartsPage>(response, 200);
      expect(body.carts, 'carts should be an array').toBeInstanceOf(Array);
      body.carts.forEach((cart, index) => cartShape(cart, `carts[${index}]`));
      return body;
    },

    /** Validate một cart đơn lẻ: status 200 + đúng cấu trúc + id khớp (nếu truyền vào). */
    async single(response: APIResponse, expectedId?: number) {
      const body = await validate.ok<Cart>(response, 200);
      cartShape(body);
      if (expectedId !== undefined) expect(body.id).toBe(expectedId);
      return body;
    },
  },

  // ── TODOS ─────────────────────────────────────────────────────────────────

  todos: {
    shape: todoShape,

    /**
     * Validate danh sách todos: status 200 + todos là mảng + từng item đúng cấu trúc.
     * todoShape đặc biệt kiểm tra completed là boolean (không phải string "true"/"false").
     */
    async list(response: APIResponse) {
      const body = await validate.ok<TodosPage>(response, 200);
      expect(body.todos, 'todos should be an array').toBeInstanceOf(Array);
      body.todos.forEach((todo, index) => todoShape(todo, `todos[${index}]`));
      return body;
    },

    /** Validate một todo đơn lẻ: status 200 + đúng cấu trúc + id khớp (nếu truyền vào). */
    async single(response: APIResponse, expectedId?: number) {
      const body = await validate.ok<Todo>(response, 200);
      todoShape(body);
      if (expectedId !== undefined) expect(body.id).toBe(expectedId);
      return body;
    },
  },
};
