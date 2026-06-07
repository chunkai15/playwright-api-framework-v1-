/**
 * get-products.spec.ts — Test suite cho Products READ API (GET /products/*)
 *
 * Tách riêng GET tests và mutation tests (POST/PUT/PATCH/DELETE) vì:
 *   - GET tests an toàn: không thay đổi state, luôn chạy được
 *   - Mutation tests phụ thuộc vào data tồn tại → nếu data bị xóa thì fail
 *   - Có thể chạy GET tests song song, mutation tests cần cẩn thận hơn
 */

import { test, expect } from '@fixtures/api.fixture';
import { validate } from '@validators/response.validator';
import { checkSorted } from '@utils/helpers';
import productData from '@data/products.json';

test.describe('Products GET API', () => {
  /**
   * TC-PROD-001 — Basic smoke: GET /products trả về data.
   * Verify có ít nhất 1 sản phẩm (total > 0 và products không rỗng).
   * validate.products.list() đồng thời check shape từng item trong array.
   */
  test('TC-PROD-001 @smoke | GET /products returns paginated list', async ({ productsClient }) => {
    const response = await productsClient.getAll();
    const body = await validate.products.list(response);
    expect(body.total).toBeGreaterThan(0);
    expect(body.products.length).toBeGreaterThan(0);
  });

  /**
   * TC-PROD-002 — GET /products/:id với ID tồn tại.
   * productData.knownIds.exists[0] là ID lấy từ test data file — đảm bảo tồn tại trong DummyJSON.
   * validate.products.single(response, id) verify id trong response khớp với id đã request.
   */
  test('TC-PROD-002 | GET /products/:id returns product', async ({ productsClient }) => {
    const id = productData.knownIds.exists[0];
    const response = await productsClient.getById(id);
    await validate.products.single(response, id);
  });

  /**
   * TC-PROD-003 — Negative: GET /products/:id với ID không tồn tại → 404.
   * productData.knownIds.notExists[0] là ID lớn bất thường (99999) không tồn tại.
   */
  test('TC-PROD-003 | GET /products/:id not found returns 404', async ({ productsClient }) => {
    const response = await productsClient.getById(productData.knownIds.notExists[0]);
    await validate.error(response, 404);
  });

  /**
   * TC-PROD-004 — Verify pagination: limit và skip hoạt động đúng.
   *
   * Kiểm tra 3 điều:
   *   1. products.length <= limit (không trả về nhiều hơn yêu cầu)
   *   2. body.skip echo lại đúng giá trị đã gửi
   *   3. body.limit echo lại đúng giá trị đã gửi
   *
   * Dùng toBeLessThanOrEqual cho products.length vì trang cuối có thể ít hơn limit.
   */
  test('TC-PROD-004 | pagination limit and skip work', async ({ productsClient }) => {
    const response = await productsClient.getAll({ limit: 5, skip: 10 });
    const body = await validate.products.list(response);
    expect(body.products.length).toBeLessThanOrEqual(5);
    expect(body.skip).toBe(10);
    expect(body.limit).toBe(5);
  });

  /**
   * TC-PROD-005 — Verify `select` param chỉ trả về field được chọn.
   *
   * Test này KHÔNG dùng validate.products.list() vì body không có đủ shape của Product
   * (thiếu price, category, description...) — validate đó sẽ fail.
   *
   * Thay vào đó cast thủ công với `as` và verify trực tiếp:
   *   - Có field 'title' ✓
   *   - Có field 'price' ✓
   *   - Không có field 'description' ✓ (không select thì không trả về)
   */
  test('TC-PROD-005 | select returns only selected fields', async ({ productsClient }) => {
    const response = await productsClient.getAll({ select: 'title,price', limit: 3 });
    expect(response.status()).toBe(200);
    const body = await response.json() as { products: Record<string, unknown>[] };
    expect(body.products.length).toBeGreaterThan(0);
    const first = body.products[0];
    expect(first).toHaveProperty('title');
    expect(first).toHaveProperty('price');
    expect(first).not.toHaveProperty('description');
  });

  /**
   * TC-PROD-006 — Verify sort theo price ascending.
   *
   * Dùng checkSorted() từ helpers.ts để verify thứ tự array:
   *   - body.products là Product[] nhưng checkSorted cần Record<string,unknown>[]
   *   - Double cast `as unknown as` là pattern an toàn để bypass TypeScript strict mode
   *
   * Error message tùy chỉnh trong expect():
   *   expect(result.sorted, `...${result.violationAt}`).toBe(true)
   *   → Khi test fail, message hiện index vi phạm → dễ debug hơn "Expected false to be true"
   */
  test('TC-PROD-006 | sort by price ascending', async ({ productsClient }) => {
    const response = await productsClient.getAll({ sortBy: 'price', order: 'asc', limit: 10 });
    const body = await validate.products.list(response);
    const result = checkSorted(body.products as unknown as Record<string, unknown>[], 'price', 'asc');
    expect(result.sorted, `Products not sorted asc by price, first violation at index ${result.violationAt}`).toBe(true);
  });

  /**
   * TC-PROD-007 — Search có kết quả: từ khóa tồn tại trong catalog.
   * productData.searchTerms.hasResults[0] là từ khóa đã biết có ít nhất 1 kết quả.
   */
  test('TC-PROD-007 | search products', async ({ productsClient }) => {
    const term = productData.searchTerms.hasResults[0];
    const response = await productsClient.search(term);
    const body = await validate.products.list(response);
    expect(body.products.length).toBeGreaterThan(0);
  });

  /**
   * TC-PROD-008 — Search không có kết quả: từ khóa vô nghĩa.
   *
   * DummyJSON trả về 200 (không phải 404) với products = [] khi không tìm thấy.
   * Đây là behavior chuẩn của search API — "tìm không ra" khác với "endpoint không tồn tại".
   * Cast thủ công vì body không có đủ ProductsPage shape.
   */
  test('TC-PROD-008 | search with no result returns empty list', async ({ productsClient }) => {
    const term = productData.searchTerms.noResults[0];
    const response = await productsClient.search(term);
    expect(response.status()).toBe(200);
    const body = await response.json() as { products: unknown[] };
    expect(body.products).toHaveLength(0);
  });

  /**
   * TC-PROD-009 — GET /products/categories trả về array object.
   * Response là array of { slug, name, url } — không có shape validator riêng
   * nên verify thủ công: là array và không rỗng.
   */
  test('TC-PROD-009 | get categories', async ({ productsClient }) => {
    const response = await productsClient.getCategories();
    expect(response.status()).toBe(200);
    const body = await response.json() as unknown[];
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);
  });

  /**
   * TC-PROD-010 — GET /products/category-list trả về string[].
   * Khác TC-009: endpoint này trả về mảng string thuần, không phải object.
   * Verify thêm: typeof body[0] === 'string' để phân biệt với object array.
   */
  test('TC-PROD-010 | get category list', async ({ productsClient }) => {
    const response = await productsClient.getCategoryList();
    expect(response.status()).toBe(200);
    const body = await response.json() as string[];
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);
    expect(typeof body[0]).toBe('string');
  });

  /**
   * TC-PROD-011 — GET /products/category/:category lọc đúng.
   *
   * Verify không chỉ có kết quả mà còn verify MỌI sản phẩm trả về đều thuộc đúng category.
   * forEach loop này phát hiện bug "filter không hoạt động" nhưng API vẫn trả về 200 với data.
   */
  test('TC-PROD-011 | get products by category', async ({ productsClient }) => {
    const category = productData.categories.valid[0];
    const response = await productsClient.getByCategory(category);
    const body = await validate.products.list(response);
    expect(body.products.length).toBeGreaterThan(0);
    body.products.forEach((p) => {
      expect(p.category).toBe(category);
    });
  });
});
