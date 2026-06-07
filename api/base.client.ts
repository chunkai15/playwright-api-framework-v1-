/**
 * base.client.ts — Class cha dùng chung cho toàn bộ API clients.
 *
 * Tại sao cần class này?
 *   Mọi client (Auth, Products, Users...) đều cần 2 thứ giống nhau:
 *     1. Object `request` của Playwright để gọi HTTP
 *     2. Hàm buildUrl() để ghép URL với query params
 *
 *   Thay vì copy-paste 2 thứ đó vào 5 client files → đặt chúng ở đây 1 lần.
 *   AuthClient, ProductsClient... kế thừa (extends) BaseClient và tự động
 *   có sẵn `request` và `buildUrl` mà không cần khai báo lại.
 *
 * Hình dung:
 *   BaseClient  ←  AuthClient
 *               ←  ProductsClient
 *               ←  UsersClient  ...
 */

import { APIRequestContext } from '@playwright/test';
import { PaginationParams } from '@types-local/api.types';

export abstract class BaseClient {
  /**
   * Constructor nhận `request` — đây là đối tượng Playwright dùng để gọi HTTP.
   *
   * `protected` — chỉ class này và các subclass mới truy cập được (không phải public).
   * `readonly`  — không thể gán lại sau khi khởi tạo, đảm bảo tính bất biến.
   *
   * Khi fixture tạo AuthClient(request), Playwright đã inject `request` với
   * baseURL từ playwright.config.ts → ta không cần hardcode URL.
   */
  constructor(protected readonly request: APIRequestContext) {}

  /**
   * Xây dựng URL hoàn chỉnh từ path và tham số query (phân trang / lọc).
   *
   * Ví dụ:
   *   buildUrl('/products', { limit: 5, skip: 10, sortBy: 'price', order: 'asc' })
   *   → '/products?limit=5&skip=10&sortBy=price&order=asc'
   *
   *   buildUrl('/products') → '/products'  (không thêm '?' khi không có params)
   *
   * Tại sao dùng URLSearchParams thay vì tự nối string?
   *   - Tự động encode ký tự đặc biệt (space → %20, & → %26...)
   *   - Tránh lỗi khi value chứa ký tự đặc biệt
   *
   * `protected` — chỉ các subclass gọi được, không expose ra ngoài.
   */
  protected buildUrl(path: string, params: PaginationParams = {}): string {
    const query = new URLSearchParams();

    // Duyệt qua tất cả entries của params object
    // Bỏ qua các field undefined/null (field không được truyền vào)
    // String(value) ép kiểu về string vì URLSearchParams chỉ chấp nhận string
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        query.set(key, String(value));
      }
    });

    const queryString = query.toString();
    // Chỉ thêm '?' khi thực sự có query string — tránh URL dạng '/products?'
    return queryString ? `${path}?${queryString}` : path;
  }
}
