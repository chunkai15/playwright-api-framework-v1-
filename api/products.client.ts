/**
 * products.client.ts — Client gọi các endpoint sản phẩm /products/*
 *
 * Bao gồm đầy đủ CRUD + search + filter theo category.
 * Tất cả phương thức trả về Promise<APIResponse> (chưa parse) để test linh hoạt.
 *
 * Endpoint tham khảo: https://dummyjson.com/docs/products
 */

import { CreateProductPayload, PaginationParams, UpdateProductPayload } from '@types-local/api.types';
import { BaseClient } from './base.client';

export class ProductsClient extends BaseClient {
  /**
   * GET /products — Lấy danh sách sản phẩm có phân trang.
   * Dùng `this.buildUrl` (từ BaseClient) để gắn query params vào URL.
   * params = {} là default value → gọi getAll() không cần truyền gì cũng được.
   */
  getAll(params: PaginationParams = {}) {
    return this.request.get(this.buildUrl('/products', params));
  }

  /**
   * GET /products/:id — Lấy chi tiết một sản phẩm theo ID.
   * Template literal (`/products/${id}`) tạo URL động.
   */
  getById(id: number) {
    return this.request.get(`/products/${id}`);
  }

  /**
   * GET /products/search?q=<query> — Tìm kiếm sản phẩm theo từ khóa.
   *
   * Tại sao không dùng buildUrl ở đây?
   *   - `q` là tham số bắt buộc đặc thù của search, không phải PaginationParam
   *   - Ta tự xây URLSearchParams để gắn `q` trước, sau đó thêm pagination params
   *   - Kết quả: /products/search?q=phone&limit=5&sortBy=price
   */
  search(query: string, params: PaginationParams = {}) {
    const searchParams = new URLSearchParams({ q: query });
    // Thêm các pagination params vào sau q (nếu có)
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.set(key, String(value));
      }
    });
    return this.request.get(`/products/search?${searchParams.toString()}`);
  }

  /**
   * GET /products/categories — Lấy danh sách categories dạng object chi tiết.
   * Response: array of { slug, name, url }
   */
  getCategories() {
    return this.request.get('/products/categories');
  }

  /**
   * GET /products/category-list — Lấy danh sách tên category dạng string[].
   * Response: ["beauty", "fragrances", "furniture", ...]
   * Khác getCategories(): đây chỉ trả về array of string, không có slug/url.
   */
  getCategoryList() {
    return this.request.get('/products/category-list');
  }

  /**
   * GET /products/category/:category — Lọc sản phẩm theo category.
   *
   * encodeURIComponent(category) — encode tên category có khoảng trắng hoặc ký tự đặc biệt.
   * Ví dụ: "skin care" → "skin%20care" (không encode sẽ tạo URL sai)
   */
  getByCategory(category: string, params: PaginationParams = {}) {
    return this.request.get(this.buildUrl(`/products/category/${encodeURIComponent(category)}`, params));
  }

  /**
   * POST /products/add — Tạo sản phẩm mới (giả lập, DummyJSON không lưu thật).
   * DummyJSON trả về 201 Created với id được gán (giả lập).
   */
  create(payload: CreateProductPayload) {
    return this.request.post('/products/add', { data: payload });
  }

  /**
   * PUT /products/:id — Thay thế toàn bộ dữ liệu sản phẩm.
   * Gửi toàn bộ object lên → server dùng data mới thay hoàn toàn cho data cũ.
   * Gọi 2 lần với cùng payload sẽ ra cùng kết quả (không bị cộng dồn).
   */
  update(id: number, payload: UpdateProductPayload) {
    return this.request.put(`/products/${id}`, { data: payload });
  }

  /**
   * PATCH /products/:id — Cập nhật một phần dữ liệu sản phẩm.
   * Khác PUT: chỉ field nào được gửi mới thay đổi, field còn lại giữ nguyên.
   * Ví dụ: patch(1, { price: 99 }) → chỉ update price, title/description không đổi.
   */
  patch(id: number, payload: UpdateProductPayload) {
    return this.request.patch(`/products/${id}`, { data: payload });
  }

  /**
   * DELETE /products/:id — Xóa sản phẩm (giả lập).
   * Response trả về DeletedResponse: { id, isDeleted: true, deletedOn: "..." }
   */
  delete(id: number) {
    return this.request.delete(`/products/${id}`);
  }
}
