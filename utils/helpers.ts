/**
 * helpers.ts — Các hàm tiện ích (utility functions) dùng chung trong tests.
 *
 * Tách ra file riêng vì:
 *   - Logic không liên quan đến HTTP hay Playwright
 *   - Có thể tái sử dụng ở nhiều test files
 *   - Dễ unit test riêng (nếu cần)
 */

/**
 * Tạo tên unique bằng cách ghép prefix + timestamp + chuỗi ngẫu nhiên.
 *
 * Tại sao cần unique name?
 *   - Nếu test tạo resource với tên cố định ("Test Product"), các lần chạy song song
 *     hoặc liên tiếp có thể conflict với nhau.
 *   - Với tên unique, mỗi test run độc lập nhau.
 *
 * Ví dụ: generateUniqueName("product") → "product-1704067200000-k3f8x2"
 *   - Date.now()   → milliseconds từ epoch (unique theo thời gian)
 *   - Math.random().toString(36).slice(2, 8) → 6 ký tự base36 ngẫu nhiên (a-z, 0-9)
 */
export function generateUniqueName(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Kiểm tra một string có phải định dạng ISO 8601 date hợp lệ không.
 *
 * ISO 8601 examples: "2024-01-15T10:30:00.000Z", "2024-01-15"
 * Dùng để validate deletedOn field trong DeletedResponse.
 *
 * Cách hoạt động:
 *   Date.parse(value) → trả về NaN nếu không parse được
 *   Number.isNaN(NaN) → true → !true → false (không phải ISO date)
 *   Number.isNaN(1704067200000) → false → !false → true (là ISO date)
 *
 * Lưu ý dùng Number.isNaN thay vì isNaN vì:
 *   isNaN("abc") → true (có type coercion)
 *   Number.isNaN("abc") → false (strict, không coerce)
 *   Date.parse trả về NaN hoặc number → cả 2 đều xử lý đúng.
 */
export function isIsoDate(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}

/**
 * Kiểm tra array của objects có được sắp xếp theo một field cụ thể không.
 *
 * Dùng trong test: verify API sort hoạt động đúng khi truyền sortBy + order params.
 *
 * @param items  - Mảng objects cần kiểm tra
 * @param key    - Tên field dùng để so sánh (keyof T đảm bảo field tồn tại trong type T)
 * @param order  - 'asc' (tăng dần, default) hoặc 'desc' (giảm dần)
 *
 * @returns Object:
 *   sorted       — true nếu toàn bộ mảng đã sorted đúng
 *   violationAt  — index của phần tử đầu tiên vi phạm thứ tự (để debug)
 *   values       — toàn bộ mảng giá trị đã extract (để debug)
 *
 * Tại sao convert sang string rồi toLowerCase trước khi so sánh?
 *   - Hỗ trợ cả field kiểu string và number mà không cần overload
 *   - toLowerCase giúp so sánh case-insensitive (chuỗi "Apple" < "banana")
 *   - Với number: String(9.99) = "9.99", so sánh lexicographic → OK với số dương
 *     (nhưng sẽ sai nếu cần so sánh số âm hoặc > 10 ký tự)
 */
export function checkSorted<T extends Record<string, unknown>>(
  items: T[],
  key: keyof T,
  order: 'asc' | 'desc' = 'asc'
): { sorted: boolean; violationAt?: number; values: unknown[] } {
  // Extract tất cả giá trị của field được chỉ định
  const values = items.map((item) => item[key]);

  // Duyệt từ index 1, so sánh phần tử hiện tại với phần tử trước đó
  for (let index = 1; index < values.length; index += 1) {
    const previous = String(values[index - 1]).toLowerCase();
    const current = String(values[index]).toLowerCase();

    // asc: previous <= current (không giảm)
    // desc: previous >= current (không tăng)
    const valid = order === 'asc' ? previous <= current : previous >= current;

    if (!valid) {
      // Trả về ngay khi tìm thấy vi phạm đầu tiên (early return)
      return { sorted: false, violationAt: index, values };
    }
  }

  return { sorted: true, values };
}
