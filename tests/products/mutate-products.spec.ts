/**
 * mutate-products.spec.ts — Test suite cho Products WRITE API (POST/PUT/PATCH/DELETE)
 *
 * Tách khỏi get-products.spec.ts vì:
 *   - Mutation tests (POST/PUT/DELETE) có thể ảnh hưởng nhau nếu chạy song song
 *   - Dễ chạy riêng: `npm run test:products` chạy cả 2 file, nhưng có thể filter nếu cần
 *
 * Lưu ý quan trọng về DummyJSON:
 *   - API KHÔNG persist data thật — mọi POST/PUT/DELETE chỉ là simulated
 *   - Server trả về response đúng format nhưng không thực sự lưu hay xóa data
 *   - Hệ quả: không cần teardown/cleanup sau test mutation
 */

import { test, expect } from '@fixtures/api.fixture';
import { validate } from '@validators/response.validator';
import productData from '@data/products.json';

test.describe('Products Mutation API', () => {
  /**
   * TC-PROD-012 — POST /products/add với full payload.
   *
   * validate.products.created() verify:
   *   - Status 201 Created (không phải 200)
   *   - Response có id (DummyJSON gán id giả)
   *   - title là string
   *
   * Sau đó verify title trong response khớp với title đã gửi.
   * DummyJSON echo lại data → test này verify "server nhận đúng data".
   */
  test('TC-PROD-012 @smoke | POST /products/add creates simulated product', async ({ productsClient }) => {
    const response = await productsClient.create(productData.validCreate.full);
    const body = await validate.products.created(response);
    expect(body.title).toBe(productData.validCreate.full.title);
  });

  /**
   * TC-PROD-013 — POST với payload minimal (chỉ có title bắt buộc).
   *
   * Verify server chấp nhận request thiếu các field optional.
   * Kiểm tra backward compat: nếu server sau này bắt buộc thêm field
   * thì test này sẽ fail → cảnh báo sớm.
   */
  test('TC-PROD-013 | POST with minimal title succeeds', async ({ productsClient }) => {
    const response = await productsClient.create(productData.validCreate.minimal);
    const body = await validate.products.created(response);
    expect(body.title).toBe(productData.validCreate.minimal.title);
  });

  /**
   * TC-PROD-014 — PUT /products/:id thay thế toàn bộ data.
   *
   * Verify 2 field đã update: title và price.
   * validate.products.single(response, id) đồng thời verify:
   *   - Status 200
   *   - id trong response khớp với id đã request
   *   - Shape cơ bản của Product
   */
  test('TC-PROD-014 @smoke | PUT /products/:id reflects updated fields', async ({ productsClient }) => {
    const id = productData.knownIds.exists[0];
    const response = await productsClient.update(id, productData.validUpdate);
    const body = await validate.products.single(response, id);
    expect(body.title).toBe(productData.validUpdate.title);
    expect(body.price).toBe(productData.validUpdate.price);
  });

  /**
   * TC-PROD-015 — Negative: PUT với ID không tồn tại → 404.
   * Verify server không silent fail (trả 200 với empty body) mà trả đúng 404.
   */
  test('TC-PROD-015 | PUT product not found returns 404', async ({ productsClient }) => {
    const response = await productsClient.update(productData.knownIds.notExists[0], productData.validUpdate);
    await validate.error(response, 404);
  });

  /**
   * TC-PROD-016 — PATCH /products/:id chỉ update 1 field (price).
   *
   * PATCH khác PUT:
   *   - PATCH: gửi { price: 9.99 } → chỉ price thay đổi, title/category giữ nguyên
   *   - PUT: gửi { price: 9.99 } → các field không gửi có thể bị xóa/reset
   *
   * Chỉ verify price vì chỉ patch price — không assert title (không thay đổi).
   */
  test('TC-PROD-016 | PATCH /products/:id updates one field', async ({ productsClient }) => {
    const id = productData.knownIds.exists[0];
    const response = await productsClient.patch(id, productData.validPatch);
    const body = await validate.products.single(response, id);
    expect(body.price).toBe(productData.validPatch.price);
  });

  /**
   * TC-PROD-017 — DELETE /products/:id: verify confirmation response.
   *
   * validate.deleted() verify:
   *   - Status 200
   *   - isDeleted: true
   *   - deletedOn: truthy (có timestamp)
   *
   * Không verify data thực sự bị xóa vì DummyJSON không persist.
   */
  test('TC-PROD-017 @smoke | DELETE /products/:id returns confirmation', async ({ productsClient }) => {
    const id = productData.knownIds.exists[0];
    const response = await productsClient.delete(id);
    await validate.deleted(response);
  });

  /**
   * TC-PROD-018 — Negative: DELETE với ID không tồn tại → 404.
   * Verify server không xử lý delete của resource không tồn tại như thể thành công.
   */
  test('TC-PROD-018 | DELETE product not found returns 404', async ({ productsClient }) => {
    const response = await productsClient.delete(productData.knownIds.notExists[0]);
    await validate.error(response, 404);
  });
});
