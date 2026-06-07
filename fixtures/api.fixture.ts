/**
 * api.fixture.ts — Chuẩn bị sẵn các API clients để inject vào tests.
 *
 * ─── Fixture là gì? ───────────────────────────────────────────────────────────
 * Fixture = "đồ dùng được chuẩn bị sẵn trước khi test chạy".
 *
 * Không có fixture, mỗi test phải tự tạo client:
 *   test('...', async ({ request }) => {
 *     const client = new ProductsClient(request);  // ← lặp ở mọi test
 *     ...
 *   })
 *
 * Có fixture, tests nhận client đã tạo sẵn:
 *   test('...', async ({ productsClient }) => {     // ← inject thẳng vào
 *     ...
 *   })
 *
 * ─── Cách hoạt động ───────────────────────────────────────────────────────────
 * base.extend<ApiFixtures>() cho phép ta thêm các "nguyên liệu" mới vào Playwright.
 * Playwright đã có sẵn `request` (dùng để gọi HTTP với baseURL từ config).
 * Ta dùng `request` đó để tạo từng API client rồi truyền cho test dùng.
 *
 * Luồng chạy của mỗi fixture:
 *   1. Tạo client mới
 *   2. Giao client cho test (await use)  ← test chạy ở đây
 *   3. Sau khi test xong, có thể dọn dẹp ở đây (hiện tại không cần)
 */

import { test as base, expect } from '@playwright/test';
import { AuthClient } from '@api/auth.client';
import { CartsClient } from '@api/carts.client';
import { ProductsClient } from '@api/products.client';
import { TodosClient } from '@api/todos.client';
import { UsersClient } from '@api/users.client';

/**
 * Khai báo danh sách fixtures của dự án để TypeScript biết kiểu của từng fixture.
 * Nhờ đây, IDE gợi ý autocomplete khi viết: async ({ pro... }) → productsClient.
 */
type ApiFixtures = {
  authClient: AuthClient;
  productsClient: ProductsClient;
  usersClient: UsersClient;
  cartsClient: CartsClient;
  todosClient: TodosClient;
};

/**
 * `test` đã được mở rộng với các API clients — export để tất cả test files import.
 *
 * Pattern của mỗi fixture:
 *   async ({ request }, use) => {
 *     await use(new XxxClient(request));
 *   }
 *
 *   { request }           — lấy `request` của Playwright (đã có baseURL từ config)
 *   new XxxClient(request) — tạo client mới, truyền request vào
 *   await use(client)      — giao client cho test; test chạy xong thì tiếp tục dòng tiếp theo
 *
 * Hiện tại không có bước dọn dẹp sau use() vì DummyJSON không lưu data thật.
 * Nếu sau này test tạo data thật cần xóa sau test, thêm code xóa sau await use().
 */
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

/**
 * Re-export `expect` để test files chỉ cần import từ 1 nơi duy nhất:
 *   import { test, expect } from '@fixtures/api.fixture';
 *
 * Không cần 2 dòng import riêng cho test và expect nữa.
 */
export { expect };
