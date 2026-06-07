/**
 * carts.client.ts — Client gọi các endpoint giỏ hàng /carts/*
 *
 * Bao gồm: lấy danh sách, lấy theo ID, lấy theo user, tạo mới, cập nhật, xóa.
 * Lưu ý: DummyJSON không persist dữ liệu thật — mọi thay đổi (POST/PUT/DELETE)
 * chỉ giả lập response mà không ảnh hưởng đến data thực tế.
 *
 * Endpoint tham khảo: https://dummyjson.com/docs/carts
 */

import { CreateCartPayload, PaginationParams, UpdateCartPayload } from '@types-local/api.types';
import { BaseClient } from './base.client';

export class CartsClient extends BaseClient {
  /** GET /carts — Lấy danh sách tất cả giỏ hàng có phân trang. */
  getAll(params: PaginationParams = {}) {
    return this.request.get(this.buildUrl('/carts', params));
  }

  /** GET /carts/:id — Lấy chi tiết một giỏ hàng theo ID. */
  getById(id: number) {
    return this.request.get(`/carts/${id}`);
  }

  /**
   * GET /carts/user/:userId — Lấy tất cả giỏ hàng của một user cụ thể.
   * Endpoint này và UsersClient.getCartsByUserId() trả về cùng dữ liệu
   * nhưng đi qua path khác. Test TC-USER-009 cross-check 2 endpoint này.
   */
  getByUserId(userId: number) {
    return this.request.get(`/carts/user/${userId}`);
  }

  /**
   * POST /carts/add — Tạo giỏ hàng mới.
   * DummyJSON trả về HTTP 201 Created (khác các endpoint tạo khác trả 200).
   * Payload cần có userId và danh sách products (id + quantity).
   */
  create(payload: CreateCartPayload) {
    return this.request.post('/carts/add', { data: payload });
  }

  /**
   * PUT /carts/:id — Cập nhật giỏ hàng.
   * Dùng UpdateCartPayload — có field `merge` để điều khiển hành vi:
   *   merge: true  → giữ sản phẩm cũ, thêm/cập nhật sản phẩm mới
   *   merge: false → thay thế toàn bộ danh sách sản phẩm
   */
  update(id: number, payload: UpdateCartPayload) {
    return this.request.put(`/carts/${id}`, { data: payload });
  }

  /**
   * DELETE /carts/:id — Xóa giỏ hàng (giả lập).
   * Response: DeletedResponse { id, isDeleted: true, deletedOn: "..." }
   */
  delete(id: number) {
    return this.request.delete(`/carts/${id}`);
  }
}
