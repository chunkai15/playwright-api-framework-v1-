/**
 * api.types.ts — Trung tâm định nghĩa kiểu dữ liệu (Type Definitions)
 *
 * File này chứa toàn bộ interface/type dùng chung cho toàn dự án.
 * Tách riêng types ra file này giúp:
 *   - Tránh circular import (vòng lặp import lẫn nhau giữa các file)
 *   - Dễ tái sử dụng: client, validator, test đều import từ 1 nguồn
 *   - TypeScript sẽ kiểm tra type tại compile-time → bắt lỗi sớm
 */

/**
 * Tham số phân trang và lọc dùng chung cho tất cả các endpoint GET /resources.
 * Tất cả field đều optional (?) vì mỗi request chỉ cần dùng 1 phần trong số đó.
 *
 *   limit  — số item trả về tối đa (mặc định API thường là 30)
 *   skip   — bỏ qua N item đầu tiên (dùng để phân trang: trang 2 = skip: 30, limit: 30)
 *   select — chỉ lấy các field cụ thể, ví dụ "title,price" → tiết kiệm bandwidth
 *   sortBy — tên field muốn sắp xếp, ví dụ "price"
 *   order  — chiều sắp xếp: 'asc' (tăng dần) hoặc 'desc' (giảm dần)
 *   delay  — số giây API giả lập độ trễ (dùng để test timeout/loading state)
 */
export interface PaginationParams {
  limit?: number;
  skip?: number;
  select?: string;
  sortBy?: string;
  order?: 'asc' | 'desc';
  delay?: number;
}

/**
 * Cấu trúc response khi API trả về lỗi (4xx, 5xx).
 * DummyJSON luôn kèm field `message` mô tả lý do lỗi.
 */
export interface ErrorResponse {
  message: string;
}

/**
 * Response xác nhận khi xóa thành công (DELETE).
 * DummyJSON không xóa dữ liệu thật mà trả về object giả lập này.
 *
 *   isDeleted  — luôn là true khi thành công
 *   deletedOn  — timestamp ISO 8601 (ví dụ: "2024-01-15T10:30:00.000Z")
 */
export interface DeletedResponse {
  id: number;
  isDeleted: boolean;
  deletedOn: string;
}

// ─── AUTH ────────────────────────────────────────────────────────────────────

/**
 * Payload gửi lên khi đăng nhập POST /auth/login.
 * expiresInMins optional — nếu bỏ qua, server dùng giá trị mặc định (30 phút).
 */
export interface LoginPayload {
  username: string;
  password: string;
  expiresInMins?: number;
}

/**
 * Response trả về sau khi đăng nhập thành công.
 * Quan trọng nhất là 2 token:
 *   accessToken  — dùng để gọi các API yêu cầu xác thực (header: Bearer <token>)
 *   refreshToken — dùng để lấy accessToken mới khi hết hạn, tránh đăng nhập lại
 */
export interface AuthResponse {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  gender: string;
  image: string;
  accessToken: string;
  refreshToken: string;
}

// ─── PRODUCTS ────────────────────────────────────────────────────────────────

/**
 * Một sản phẩm trong catalog. brand là optional vì một số sản phẩm không có thương hiệu.
 */
export interface Product {
  id: number;
  title: string;
  description: string;
  price: number;
  discountPercentage: number;
  rating: number;
  stock: number;
  brand?: string;
  category: string;
  thumbnail: string;
  images: string[];
}

/**
 * Response phân trang khi GET /products.
 * total — tổng số sản phẩm trong DB (không phải số trả về lần này)
 * skip/limit — echo lại tham số đã gửi, dùng để verify phân trang hoạt động đúng
 */
export interface ProductsPage {
  products: Product[];
  total: number;
  skip: number;
  limit: number;
}

/**
 * Payload khi tạo sản phẩm mới POST /products/add.
 * title là bắt buộc, các field còn lại optional.
 */
export interface CreateProductPayload {
  title: string;
  description?: string;
  price?: number;
  category?: string;
  stock?: number;
}

/**
 * Partial<T> là utility type của TypeScript — tất cả field của T đều thành optional.
 * Dùng cho cả PUT (thay toàn bộ) và PATCH (thay 1 phần) để tái sử dụng type.
 */
export type UpdateProductPayload = Partial<CreateProductPayload>;

// ─── USERS ───────────────────────────────────────────────────────────────────

/** Thông tin tóc của user — nested object. */
export interface UserHair {
  color: string;
  type: string;
}

/** Địa chỉ của user — nested object. */
export interface UserAddress {
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
}

/**
 * Một user. hair và address là optional vì không phải endpoint nào cũng trả đủ chi tiết.
 * Khi dùng `select` param thì các nested object này có thể bị thiếu.
 */
export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  phone: string;
  image: string;
  age: number;
  gender: string;
  hair?: UserHair;
  address?: UserAddress;
}

/** Response phân trang khi GET /users. Cấu trúc tương tự ProductsPage. */
export interface UsersPage {
  users: User[];
  total: number;
  skip: number;
  limit: number;
}

// ─── CARTS ───────────────────────────────────────────────────────────────────

/**
 * Một dòng sản phẩm trong giỏ hàng.
 * total = price * quantity (trước discount)
 * discountedTotal = total sau khi áp discount
 */
export interface CartProduct {
  id: number;
  title: string;
  price: number;
  quantity: number;
  total: number;
  discountPercentage: number;
  discountedTotal: number;
  thumbnail?: string;
}

/**
 * Giỏ hàng của một user.
 * totalProducts — số loại sản phẩm khác nhau trong giỏ
 * totalQuantity — tổng số lượng (quantity) của tất cả sản phẩm
 */
export interface Cart {
  id: number;
  products: CartProduct[];
  total: number;
  discountedTotal: number;
  userId: number;
  totalProducts: number;
  totalQuantity: number;
}

/** Response phân trang khi GET /carts. */
export interface CartsPage {
  carts: Cart[];
  total: number;
  skip: number;
  limit: number;
}

/**
 * Payload tạo giỏ hàng mới. products là array inline (không dùng CartProduct)
 * vì khi tạo chỉ cần id + quantity, không cần title/price (server tự tính).
 */
export interface CreateCartPayload {
  userId: number;
  products: Array<{
    id: number;
    quantity: number;
  }>;
}

/**
 * Payload cập nhật giỏ hàng.
 * merge: true → giữ sản phẩm cũ và thêm/sửa sản phẩm mới
 * merge: false (default) → thay thế toàn bộ danh sách sản phẩm
 */
export interface UpdateCartPayload {
  merge?: boolean;
  products: Array<{
    id: number;
    quantity: number;
  }>;
}

// ─── TODOS ───────────────────────────────────────────────────────────────────

/** Một todo item. completed là boolean (không phải string "true"/"false"). */
export interface Todo {
  id: number;
  todo: string;
  completed: boolean;
  userId: number;
}

/** Response phân trang khi GET /todos. */
export interface TodosPage {
  todos: Todo[];
  total: number;
  skip: number;
  limit: number;
}

/** Payload tạo todo mới. Cả 3 field đều bắt buộc khi tạo mới. */
export interface CreateTodoPayload {
  todo: string;
  completed: boolean;
  userId: number;
}

/**
 * Partial<CreateTodoPayload> cho phép cập nhật từng field riêng lẻ,
 * ví dụ chỉ update completed mà không cần gửi lại todo và userId.
 */
export type UpdateTodoPayload = Partial<CreateTodoPayload>;
