/**
 * auth.client.ts — Client gọi các endpoint xác thực /auth/*
 *
 * Kế thừa BaseClient để dùng `this.request` (Playwright APIRequestContext).
 * Không cần khai báo constructor vì BaseClient đã xử lý.
 *
 * Endpoint tham khảo: https://dummyjson.com/docs/auth
 */

import { AuthResponse } from '@types-local/api.types';
import { BaseClient } from './base.client';

export class AuthClient extends BaseClient {
  /**
   * POST /auth/login — Đăng nhập và nhận access/refresh token.
   *
   * Trả về Promise<APIResponse> (chưa parse JSON) để test tự quyết định:
   *   - Validate status code
   *   - Parse body theo kiểu mong muốn
   *
   * expiresInMins — thời gian hết hạn của accessToken (phút).
   *   Default = 30. Có thể set thấp để test "token expired" scenario.
   */
  login(username: string, password: string, expiresInMins = 30) {
    return this.request.post('/auth/login', {
      // `data` tự động set Content-Type: application/json và serialize object
      data: { username, password, expiresInMins },
    });
  }

  /**
   * GET /auth/me — Lấy thông tin user đang đăng nhập dựa vào accessToken.
   *
   * Header Authorization: Bearer <token> là chuẩn JWT authentication.
   * Nếu token hết hạn hoặc sai → server trả về 401 Unauthorized.
   */
  getMe(accessToken: string) {
    return this.request.get('/auth/me', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
  }

  /**
   * POST /auth/refresh — Lấy accessToken mới bằng refreshToken.
   *
   * Tại sao cần refreshToken?
   *   - accessToken tồn tại ngắn (vài phút → vài giờ) để giảm rủi ro bị đánh cắp
   *   - refreshToken tồn tại dài hơn, dùng để lấy accessToken mới mà không cần
   *     user nhập lại username/password
   */
  refreshToken(refreshToken: string, expiresInMins = 30) {
    return this.request.post('/auth/refresh', {
      data: { refreshToken, expiresInMins },
    });
  }

  /**
   * Helper tiện lợi: thực hiện login và trả về accessToken string trực tiếp.
   *
   * Tại sao cần hàm này?
   *   - Nhiều test cần accessToken để setup (gọi /auth/me, test endpoint protected...)
   *   - Thay vì mỗi test phải: login → await response.json() → lấy accessToken,
   *     ta gói gọn 3 bước đó vào 1 hàm.
   *
   * Đây là hàm `async` vì cần `await` kết quả HTTP response.
   * Các hàm khác (login, getMe...) KHÔNG async — chúng trả về Promise<APIResponse>
   * để test tự await, tránh double-await.
   */
  async getAccessToken(username: string, password: string): Promise<string> {
    const response = await this.login(username, password);
    // `as AuthResponse` ép TypeScript tin rằng body có shape của AuthResponse
    const body = (await response.json()) as AuthResponse;
    return body.accessToken;
  }
}
