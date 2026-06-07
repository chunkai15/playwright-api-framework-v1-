/**
 * users.client.ts — Client gọi các endpoint người dùng /users/*
 *
 * Users là read-only trong framework này (không có POST/PUT/DELETE user).
 * Bao gồm: lấy danh sách, tìm kiếm, lọc, và lấy dữ liệu liên quan (carts, todos).
 *
 * Endpoint tham khảo: https://dummyjson.com/docs/users
 */

import { PaginationParams } from '@types-local/api.types';
import { BaseClient } from './base.client';

export class UsersClient extends BaseClient {
  /** GET /users — Lấy danh sách users có phân trang. */
  getAll(params: PaginationParams = {}) {
    return this.request.get(this.buildUrl('/users', params));
  }

  /** GET /users/:id — Lấy chi tiết user theo ID. */
  getById(id: number) {
    return this.request.get(`/users/${id}`);
  }

  /**
   * GET /users/search?q=<query> — Tìm kiếm user theo tên.
   * encodeURIComponent đảm bảo query có khoảng trắng được encode đúng.
   * Ví dụ: search("john doe") → /users/search?q=john%20doe
   */
  search(query: string) {
    return this.request.get(`/users/search?q=${encodeURIComponent(query)}`);
  }

  /**
   * GET /users/filter?key=<key>&value=<value> — Lọc user theo attribute cụ thể.
   *
   * Ví dụ: filterBy('hair.color', 'Brown') → lọc user có tóc màu nâu.
   * DummyJSON hỗ trợ filter theo nested field dùng dot notation (hair.color, address.city).
   *
   * Cả key lẫn value đều được encodeURIComponent để an toàn với giá trị đặc biệt.
   */
  filterBy(key: string, value: string) {
    return this.request.get(`/users/filter?key=${encodeURIComponent(key)}&value=${encodeURIComponent(value)}`);
  }

  /**
   * GET /users/:userId/carts — Lấy tất cả giỏ hàng của user.
   * Endpoint "nested resource" — resource con (carts) thuộc về resource cha (user).
   * Kết quả tương đương GET /carts/user/:userId nhưng đi qua endpoint của users.
   */
  getCartsByUserId(userId: number) {
    return this.request.get(`/users/${userId}/carts`);
  }

  /**
   * GET /users/:userId/todos — Lấy tất cả todos của user.
   * Tương tự getCartsByUserId — nested resource pattern.
   */
  getTodosByUserId(userId: number) {
    return this.request.get(`/users/${userId}/todos`);
  }
}
