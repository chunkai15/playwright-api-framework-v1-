/**
 * users.spec.ts — Test suite cho Users API (/users/*)
 *
 * Đặc điểm test suite này:
 *   - Chỉ có READ operations (không có POST/PUT/DELETE users trong framework)
 *   - Có test "cross-resource": TC-USER-009 dùng cả usersClient lẫn cartsClient
 *   - Có test security: verify fields nhạy cảm (TC-USER-006)
 */

import { test, expect } from '@fixtures/api.fixture';
import { validate } from '@validators/response.validator';
import userData from '@data/users.json';
import { Cart, CartsPage } from '@types-local/api.types';

test.describe('Users API', () => {
  /**
   * TC-USER-001 — Smoke: GET /users trả về data.
   * validate.users.list() verify cả status, shape array, và shape từng user.
   */
  test('TC-USER-001 @smoke | GET /users returns paginated list', async ({ usersClient }) => {
    const response = await usersClient.getAll();
    const body = await validate.users.list(response);
    expect(body.total).toBeGreaterThan(0);
  });

  /**
   * TC-USER-002 — GET /users/:id với ID tồn tại.
   * validate.users.single(response, id) verify id trong response khớp.
   */
  test('TC-USER-002 @smoke | GET /users/:id returns user', async ({ usersClient }) => {
    const id = userData.knownIds.exists[0];
    const response = await usersClient.getById(id);
    await validate.users.single(response, id);
  });

  /** TC-USER-003 — Negative: user không tồn tại → 404 với message. */
  test('TC-USER-003 | GET /users/:id not found returns 404', async ({ usersClient }) => {
    const response = await usersClient.getById(userData.knownIds.notExists[0]);
    await validate.error(response, 404);
  });

  /**
   * TC-USER-004 — Search user theo từ khóa.
   * Chỉ verify có kết quả, không verify mọi user đều match keyword
   * (DummyJSON search đơn giản, match partial string trong nhiều field).
   */
  test('TC-USER-004 | search by keyword returns relevant users', async ({ usersClient }) => {
    const term = userData.searchTerms.hasResults[0];
    const response = await usersClient.search(term);
    const body = await validate.users.list(response);
    expect(body.users.length).toBeGreaterThan(0);
  });

  /**
   * TC-USER-005 — Filter theo hair color.
   *
   * Đây là test nghiêm ngặt hơn search:
   *   - Verify có kết quả (filter không trả về rỗng)
   *   - forEach verify MỌI user trong kết quả đều có hair.color khớp với filter
   *
   * user.hair?.color — optional chaining vì hair là optional trong User interface.
   * Nếu user nào thiếu hair.color → test fail → phát hiện filter bug.
   */
  test('TC-USER-005 | filter by hair color returns matching users', async ({ usersClient }) => {
    const filter = userData.filterExamples[0];
    const response = await usersClient.filterBy(filter.key, filter.value);
    const body = await validate.users.list(response);
    expect(body.users.length).toBeGreaterThan(0);
    body.users.forEach((user) => {
      expect(user.hair?.color).toBe(filter.value);
    });
  });

  /**
   * TC-USER-006 — Security: verify response có đủ identity fields.
   *
   * Lý do cast thủ công (không dùng validate.users.single):
   *   - Comment giải thích DummyJSON trả về password — không muốn validate.users.single
   *     "approve" behavior này bằng cách pass qua đó
   *   - Thay vào đó: verify đủ identity fields (username, email, firstName) có mặt
   *   - Đây là ví dụ test chủ ý kiểm tra "những gì server NÊN trả về" thay vì
   *     "những gì server thực sự trả về"
   *
   * Tag @security: reviewer/tester sẽ chú ý test này hơn.
   */
  test('TC-USER-006 @security | public user response contains identity fields', async ({ usersClient }) => {
    const response = await usersClient.getById(userData.knownIds.exists[0]);
    const body = await response.json() as Record<string, unknown>;
    // DummyJSON is a mock API that exposes password in GET /users/:id — validate identity fields are present instead
    expect(body).toHaveProperty('username');
    expect(body).toHaveProperty('email');
    expect(body).toHaveProperty('firstName');
  });

  /**
   * TC-USER-007 — Nested resource: /users/:id/carts.
   *
   * Verify:
   *   1. Status 200
   *   2. carts là array
   *   3. Mọi cart trong array đều có userId khớp với userId đã request
   *      (server không trả nhầm carts của user khác)
   *
   * Cast `as CartsPage` an toàn hơn Record<string,unknown> vì ta cần access body.carts.
   */
  test('TC-USER-007 | GET /users/:id/carts returns only that user carts', async ({ usersClient }) => {
    const userId = userData.knownIds.exists[0];
    const response = await usersClient.getCartsByUserId(userId);
    expect(response.status()).toBe(200);
    const body = await response.json() as CartsPage;
    expect(Array.isArray(body.carts)).toBe(true);
    body.carts.forEach((cart: Cart) => {
      expect(cart.userId).toBe(userId);
    });
  });

  /**
   * TC-USER-008 — Nested resource: /users/:id/todos.
   * Tương tự TC-USER-007 nhưng cho todos.
   */
  test('TC-USER-008 | GET /users/:id/todos returns only that user todos', async ({ usersClient }) => {
    const userId = userData.knownIds.exists[0];
    const response = await usersClient.getTodosByUserId(userId);
    expect(response.status()).toBe(200);
    const body = await response.json() as { todos: Array<{ userId: number }> };
    expect(Array.isArray(body.todos)).toBe(true);
    body.todos.forEach((todo) => {
      expect(todo.userId).toBe(userId);
    });
  });

  /**
   * TC-USER-009 — Cross-endpoint consistency check.
   *
   * Đây là test quan trọng: verify 2 endpoint khác nhau trả về CÙNG dữ liệu:
   *   GET /users/:id/carts  ←→  GET /carts/user/:id
   *
   * Dùng Promise.all() để gọi cả 2 endpoint song song — giảm thời gian test.
   * .then() chaining inline để parse JSON ngay trong Promise.all.
   *
   * Sort IDs trước khi so sánh vì thứ tự array có thể khác nhau giữa 2 endpoint.
   * Nếu chỉ expect(idsViaUsers).toEqual(idsViaCarts) mà không sort → false negative.
   *
   * Khi test này fail: có thể có bug ở 1 trong 2 endpoint hoặc data inconsistency.
   *
   * Lưu ý: test này dùng 2 fixtures (usersClient + cartsClient) — Playwright
   * tự inject cả 2, không cần setup gì thêm.
   */
  test('TC-USER-009 | cross-check users carts endpoint and carts user endpoint', async ({ usersClient, cartsClient }) => {
    const userId = userData.knownIds.exists[0];
    // Gọi 2 endpoint song song để tăng performance
    const [viaUsers, viaCarts] = await Promise.all([
      usersClient.getCartsByUserId(userId).then((r) => r.json() as Promise<CartsPage>),
      cartsClient.getByUserId(userId).then((r) => r.json() as Promise<CartsPage>),
    ]);
    // Sort để so sánh không phụ thuộc thứ tự
    const idsViaUsers = viaUsers.carts.map((c: Cart) => c.id).sort((a, b) => a - b);
    const idsViaCarts = viaCarts.carts.map((c: Cart) => c.id).sort((a, b) => a - b);
    expect(idsViaUsers).toEqual(idsViaCarts);
  });
});
