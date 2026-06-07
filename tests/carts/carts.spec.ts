/**
 * carts.spec.ts — Test suite cho Carts API (/carts/*)
 *
 * Bao gồm cả READ và WRITE operations vì carts không có file riêng cho mutations.
 * Noteworthy test: TC-CART-005 verify business logic (tính toán totalQuantity).
 */

import { test, expect } from '@fixtures/api.fixture';
import { validate } from '@validators/response.validator';
import cartData from '@data/carts.json';
import { CartProduct } from '@types-local/api.types';

// Khai báo Cart type inline trong test để dùng cho type cast
type Cart = Awaited<ReturnType<typeof validate.carts.single>>;

test.describe('Carts API', () => {
  /** TC-CART-001 — Smoke: GET /carts trả về data. */
  test('TC-CART-001 @smoke | GET /carts returns paginated list', async ({ cartsClient }) => {
    const response = await cartsClient.getAll();
    const body = await validate.carts.list(response);
    expect(body.total).toBeGreaterThan(0);
  });

  /**
   * TC-CART-002 — GET /carts/:id với ID tồn tại.
   * validate.carts.single() verify id, userId, products array, total, totalQuantity.
   */
  test('TC-CART-002 @smoke | GET /carts/:id returns cart', async ({ cartsClient }) => {
    const id = cartData.knownIds.exists[0];
    const response = await cartsClient.getById(id);
    await validate.carts.single(response, id);
  });

  /** TC-CART-003 — Negative: cart không tồn tại → 404. */
  test('TC-CART-003 | GET /carts/:id not found returns 404', async ({ cartsClient }) => {
    const response = await cartsClient.getById(cartData.knownIds.notExists[0]);
    await validate.error(response, 404);
  });

  /**
   * TC-CART-004 — GET /carts/user/:id filter đúng.
   * Verify mọi cart trong kết quả đều thuộc đúng userId.
   * cart.userId === userId → nếu server trả nhầm cart của user khác sẽ bị phát hiện.
   */
  test('TC-CART-004 | GET /carts/user/:id returns only user carts', async ({ cartsClient }) => {
    const userId = cartData.knownUserIds.exists[0];
    const response = await cartsClient.getByUserId(userId);
    const body = await validate.carts.list(response);
    body.carts.forEach((cart) => {
      expect(cart.userId).toBe(userId);
    });
  });

  /**
   * TC-CART-005 — Business logic: totalQuantity = sum of all product quantities.
   *
   * Đây là test quan trọng nhất trong suite này:
   *   - Không chỉ verify "field tồn tại" mà verify "tính toán đúng"
   *   - totalQuantity = sum(product.quantity) với mọi product trong cart
   *
   * Array.reduce() tính tổng:
   *   (sum, p) => sum + p.quantity
   *   Bắt đầu với 0, cộng dần quantity của từng CartProduct.
   *
   * Nếu server có bug trong tính toán totalQuantity → test này phát hiện.
   */
  test('TC-CART-005 | cart totalQuantity matches product quantities', async ({ cartsClient }) => {
    const id = cartData.knownIds.exists[0];
    const response = await cartsClient.getById(id);
    const body = await validate.carts.single(response, id);
    const sumQuantity = body.products.reduce((sum: number, p: CartProduct) => sum + p.quantity, 0);
    expect(body.totalQuantity).toBe(sumQuantity);
  });

  /**
   * TC-CART-006 — POST /carts/add tạo giỏ hàng.
   *
   * Khác các POST khác: DummyJSON trả về 201 cho cart creation (không phải 200).
   * → Dùng validate.ok<Cart>(response, 201) thay vì validate.ok(response, 200).
   *
   * validate.carts.shape(body) — gọi trực tiếp shape function (exposed qua shape: cartShape)
   * để verify body sau khi đã parse riêng.
   *
   * Verify userId và products.length để đảm bảo server nhận đúng data đã gửi.
   */
  test('TC-CART-006 | POST /carts/add returns simulated cart', async ({ cartsClient }) => {
    const response = await cartsClient.create(cartData.validCreate);
    // DummyJSON returns 201 for cart creation
    const body = await validate.ok<Cart>(response, 201);
    validate.carts.shape(body);
    expect(body.userId).toBe(cartData.validCreate.userId);
    expect(body.products.length).toBeGreaterThan(0);
  });

  /**
   * TC-CART-007 — PUT /carts/:id cập nhật giỏ hàng.
   * validate.carts.single(response, id) verify id khớp sau update.
   * Verify products.length > 0 để biết update không xóa hết products.
   */
  test('TC-CART-007 | PUT /carts/:id updates cart', async ({ cartsClient }) => {
    const id = cartData.knownIds.exists[0];
    const response = await cartsClient.update(id, cartData.validUpdate);
    const body = await validate.carts.single(response, id);
    expect(body.products.length).toBeGreaterThan(0);
  });

  /**
   * TC-CART-008 — DELETE /carts/:id.
   * validate.deleted() verify isDeleted: true + deletedOn tồn tại.
   */
  test('TC-CART-008 | DELETE /carts/:id returns confirmation', async ({ cartsClient }) => {
    const id = cartData.knownIds.exists[0];
    const response = await cartsClient.delete(id);
    await validate.deleted(response);
  });
});
