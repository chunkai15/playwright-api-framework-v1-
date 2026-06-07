/**
 * todos.client.ts — Client gọi các endpoint todo /todos/*
 *
 * Đặc điểm nổi bật: có endpoint /todos/random để lấy todo ngẫu nhiên —
 * endpoint này thường dùng để test "shape validation" khi không biết trước ID.
 *
 * Endpoint tham khảo: https://dummyjson.com/docs/todos
 */

import { CreateTodoPayload, PaginationParams, UpdateTodoPayload } from '@types-local/api.types';
import { BaseClient } from './base.client';

export class TodosClient extends BaseClient {
  /** GET /todos — Lấy danh sách todos có phân trang. */
  getAll(params: PaginationParams = {}) {
    return this.request.get(this.buildUrl('/todos', params));
  }

  /** GET /todos/:id — Lấy chi tiết một todo theo ID. */
  getById(id: number) {
    return this.request.get(`/todos/${id}`);
  }

  /**
   * GET /todos/random hoặc /todos/random/:count — Lấy todo ngẫu nhiên.
   *
   * count = undefined → GET /todos/random   → trả về 1 Todo object
   * count = 3         → GET /todos/random/3 → trả về Todo[] (array 3 phần tử)
   *
   * Lưu ý: response shape KHÁC nhau khi có/không có count:
   *   - Không có count: { id, todo, completed, userId }  (single object)
   *   - Có count:       [ { id, todo, ... }, ... ]       (array)
   * → Test phải xử lý 2 case riêng biệt.
   */
  getRandom(count?: number) {
    return this.request.get(count ? `/todos/random/${count}` : '/todos/random');
  }

  /**
   * GET /todos/user/:userId — Lấy tất cả todos của một user.
   * Nested resource: todos thuộc về user.
   */
  getByUserId(userId: number) {
    return this.request.get(`/todos/user/${userId}`);
  }

  /**
   * POST /todos/add — Tạo todo mới (giả lập).
   * DummyJSON trả về HTTP 201 Created.
   */
  create(payload: CreateTodoPayload) {
    return this.request.post('/todos/add', { data: payload });
  }

  /**
   * PUT /todos/:id — Cập nhật todo (thường dùng để toggle completed).
   * UpdateTodoPayload = Partial<CreateTodoPayload> → có thể chỉ gửi { completed: true }.
   */
  update(id: number, payload: UpdateTodoPayload) {
    return this.request.put(`/todos/${id}`, { data: payload });
  }

  /**
   * DELETE /todos/:id — Xóa todo (giả lập).
   * Response: DeletedResponse { id, isDeleted: true, deletedOn: "..." }
   */
  delete(id: number) {
    return this.request.delete(`/todos/${id}`);
  }
}
