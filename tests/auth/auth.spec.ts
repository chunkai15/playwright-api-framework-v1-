/**
 * auth.spec.ts — Test suite cho Auth API (/auth/*)
 *
 * ─── Quy ước đặt tên test ─────────────────────────────────────────────────────
 * 'TC-AUTH-001 @smoke | tên mô tả'
 *   TC-AUTH-NNN  — Test Case ID: domain + số thứ tự (dễ reference trong bug report)
 *   @smoke       — tag để chạy subset: `npm run test:smoke` chỉ chạy các test có tag này
 *   @security    — tag cho các test liên quan bảo mật
 *   Phần sau |   — mô tả hành vi expected theo format "action → result"
 *
 * ─── Import strategy ──────────────────────────────────────────────────────────
 * Import `test, expect` từ fixture (không phải @playwright/test trực tiếp)
 * để có sẵn các API client đã inject.
 *
 * authData từ @data/auth.json — test data tách riêng khỏi logic:
 *   - Thay đổi credentials không cần sửa code test
 *   - Dễ đọc: test nói "dùng validUser" không phải hardcode "user_xxx / pass123"
 */

import { test, expect } from '@fixtures/api.fixture';
import { validate } from '@validators/response.validator';
import authData from '@data/auth.json';

test.describe('Auth API', () => {
  /**
   * TC-AUTH-001 — Happy path: đăng nhập hợp lệ.
   *
   * Verify:
   *   1. validate.auth.login() kiểm tra status 200 + có accessToken + refreshToken
   *   2. username trong response khớp với username đã gửi (server echo lại đúng user)
   *
   * Tag @smoke: test này chạy trong mọi pipeline, kể cả fast smoke check.
   */
  test('TC-AUTH-001 @smoke | valid login returns tokens', async ({ authClient }) => {
    const response = await authClient.login(authData.validUser.username, authData.validUser.password);
    const body = await validate.auth.login(response);
    expect(body.username).toBe(authData.validUser.username);
  });

  /**
   * TC-AUTH-002 — Negative: đăng nhập sai credentials.
   *
   * Verify:
   *   - Server trả về 400 Bad Request (không phải 401 — DummyJSON behavior)
   *   - Body có field `message` giải thích lý do lỗi
   *
   * Tag @security: test này verify server không cho phép truy cập trái phép.
   */
  test('TC-AUTH-002 @security | invalid login returns error', async ({ authClient }) => {
    const response = await authClient.login(authData.invalidUser.username, authData.invalidUser.password);
    await validate.error(response, 400);
  });

  /**
   * TC-AUTH-003 — Verify flow 2 bước: login → getMe.
   *
   * Test này kiểm tra end-to-end auth flow:
   *   Bước 1: Login → lấy accessToken (validate.auth.login tái sử dụng từ TC-001)
   *   Bước 2: Dùng accessToken để gọi /auth/me → server nhận diện đúng user
   *
   * validate.ok<Record<string, unknown>>(response, 200):
   *   - Generic Record<string, unknown> vì chỉ cần check 2 field cụ thể
   *   - Không cần validate toàn bộ User shape ở đây
   *
   * Comment về DummyJSON: mock API này trả lại password trong response —
   * bình thường không nên xảy ra. Comment giải thích lý do test không assert password.
   */
  test('TC-AUTH-003 @smoke | get current user with access token', async ({ authClient }) => {
    const login = await validate.auth.login(
      await authClient.login(authData.validUser.username, authData.validUser.password)
    );
    const body = await validate.ok<Record<string, unknown>>(await authClient.getMe(login.accessToken), 200);
    expect(body).toHaveProperty('username', authData.validUser.username);
    expect(body).toHaveProperty('email');
    // DummyJSON is a mock API that returns password in responses; asserting on presence of user identity fields instead
  });

  /**
   * TC-AUTH-004 — Verify refresh token flow.
   *
   * Flow:
   *   Login → lấy refreshToken → gọi /auth/refresh → nhận cặp token mới
   *
   * Chỉ verify structure (có accessToken + refreshToken) không verify value
   * vì token mới sẽ khác token cũ → không thể assertEqual cứng.
   */
  test('TC-AUTH-004 | refresh token returns new token payload', async ({ authClient }) => {
    const login = await validate.auth.login(
      await authClient.login(authData.validUser.username, authData.validUser.password)
    );
    const body = await validate.ok(await authClient.refreshToken(login.refreshToken), 200);
    expect(body).toHaveProperty('accessToken');
    expect(body).toHaveProperty('refreshToken');
  });
});
