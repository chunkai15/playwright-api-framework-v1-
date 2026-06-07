/**
 * todos.spec.ts — Test suite cho Todos API (/todos/*)
 *
 * Đặc điểm nổi bật:
 *   - Endpoint /todos/random có 2 behavior khác nhau (single vs array)
 *     tùy thuộc có truyền count hay không → 2 test riêng (TC-TODO-004 và TC-TODO-005)
 *   - TC-TODO-009: test kiểu dữ liệu (completed là boolean, không phải string)
 */

import { test, expect } from '@fixtures/api.fixture';
import { validate } from '@validators/response.validator';
import { Todo } from '@types-local/api.types';
import todoData from '@data/todos.json';

test.describe('Todos API', () => {
  /** TC-TODO-001 — Smoke: GET /todos trả về data có phân trang. */
  test('TC-TODO-001 @smoke | GET /todos returns paginated list', async ({ todosClient }) => {
    const response = await todosClient.getAll();
    const body = await validate.todos.list(response);
    expect(body.total).toBeGreaterThan(0);
  });

  /**
   * TC-TODO-002 — GET /todos/:id với ID tồn tại.
   * validate.todos.single() verify id, todo (string), completed (boolean), userId.
   */
  test('TC-TODO-002 | GET /todos/:id returns todo', async ({ todosClient }) => {
    const id = todoData.knownIds.exists[0];
    const response = await todosClient.getById(id);
    await validate.todos.single(response, id);
  });

  /** TC-TODO-003 — Negative: todo không tồn tại → 404. */
  test('TC-TODO-003 | GET /todos/:id not found returns 404', async ({ todosClient }) => {
    const response = await todosClient.getById(todoData.knownIds.notExists[0]);
    await validate.error(response, 404);
  });

  /**
   * TC-TODO-004 — GET /todos/random không có count → trả về 1 Todo object.
   *
   * Response là single object (không phải array) — không dùng validate.todos.single()
   * vì endpoint này không có ID xác định trước.
   *
   * Verify thủ công từng field với typeof:
   *   - typeof body.id === 'number'
   *   - typeof body.todo === 'string'
   *   - typeof body.completed === 'boolean'  ← quan trọng: không phải string "true"
   *   - typeof body.userId === 'number'
   */
  test('TC-TODO-004 @smoke | GET /todos/random returns valid todo', async ({ todosClient }) => {
    const response = await todosClient.getRandom();
    expect(response.status()).toBe(200);
    const body = await response.json() as Todo;
    expect(typeof body.id).toBe('number');
    expect(typeof body.todo).toBe('string');
    expect(typeof body.completed).toBe('boolean');
    expect(typeof body.userId).toBe('number');
  });

  /**
   * TC-TODO-005 — GET /todos/random/:n → trả về array với đúng n phần tử.
   *
   * Khác TC-TODO-004: truyền count=3 → response là Todo[] (array), không phải Todo.
   * Verify:
   *   1. Là array (Array.isArray)
   *   2. Có đúng 3 phần tử (toHaveLength)
   *   3. Mỗi phần tử có đủ fields kiểu đúng (forEach)
   *
   * DummyJSON consistent: random với count luôn trả về đúng số lượng yêu cầu.
   */
  test('TC-TODO-005 | GET /todos/random/:n returns requested count', async ({ todosClient }) => {
    const count = 3;
    const response = await todosClient.getRandom(count);
    expect(response.status()).toBe(200);
    const body = await response.json() as Todo[];
    expect(Array.isArray(body)).toBe(true);
    expect(body).toHaveLength(count);
    body.forEach((todo) => {
      expect(typeof todo.id).toBe('number');
      expect(typeof todo.todo).toBe('string');
      expect(typeof todo.completed).toBe('boolean');
    });
  });

  /**
   * TC-TODO-006 — POST /todos/add tạo todo mới.
   *
   * DummyJSON trả về 201 cho todo creation.
   * Verify toàn bộ 4 field được echo lại đúng:
   *   - id: có (DummyJSON gán)
   *   - todo: khớp với payload
   *   - completed: khớp với payload (false hoặc true)
   *   - userId: khớp với payload
   *
   * Không dùng validate.todos.single() vì status là 201 không phải 200.
   */
  test('TC-TODO-006 | POST /todos/add returns simulated todo', async ({ todosClient }) => {
    const response = await todosClient.create(todoData.validCreate);
    expect(response.status()).toBe(201);
    const body = await response.json() as Todo;
    expect(typeof body.id).toBe('number');
    expect(body.todo).toBe(todoData.validCreate.todo);
    expect(body.completed).toBe(todoData.validCreate.completed);
    expect(body.userId).toBe(todoData.validCreate.userId);
  });

  /**
   * TC-TODO-007 — PUT /todos/:id update completed status.
   *
   * Use case phổ biến nhất cho PUT todo: toggle completed true ↔ false.
   * validate.todos.single(response, id) verify shape + id khớp.
   * Sau đó verify completed đã được update đúng giá trị mới.
   */
  test('TC-TODO-007 | PUT /todos/:id updates completed status', async ({ todosClient }) => {
    const id = todoData.knownIds.exists[0];
    const response = await todosClient.update(id, todoData.validUpdate);
    const body = await validate.todos.single(response, id);
    expect(body.completed).toBe(todoData.validUpdate.completed);
  });

  /**
   * TC-TODO-008 — DELETE /todos/:id.
   * validate.deleted() verify isDeleted: true + deletedOn tồn tại.
   */
  test('TC-TODO-008 | DELETE /todos/:id returns confirmation', async ({ todosClient }) => {
    const id = todoData.knownIds.exists[0];
    const response = await todosClient.delete(id);
    await validate.deleted(response);
  });

  /**
   * TC-TODO-009 — Type safety: completed luôn là boolean.
   *
   * Tại sao test này cần thiết?
   *   - Nhiều API trả về completed là string "true"/"false" thay vì boolean
   *   - JavaScript "false" (string) là truthy → if ("false") sẽ chạy → bug ngầm
   *   - Test này verify DummyJSON trả đúng boolean type cho tất cả todos
   *
   * Lấy 5 items (limit: 5) để verify representative sample, không cần tất cả.
   */
  test('TC-TODO-009 | completed is boolean', async ({ todosClient }) => {
    const response = await todosClient.getAll({ limit: 5 });
    const body = await validate.todos.list(response);
    body.todos.forEach((todo) => {
      expect(typeof todo.completed).toBe('boolean');
    });
  });
});
