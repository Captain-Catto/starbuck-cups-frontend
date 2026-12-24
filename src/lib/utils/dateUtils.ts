/**
 * Tính thời gian từ một thời điểm đến hiện tại
 * Trả về chuỗi dạng "X giây/phút/giờ/ngày/tháng/năm trước"
 */
export function timeAgo(date: string | Date): string {
  const now = new Date();
  const past = new Date(date);
  // Purchases entered by hand are dated noon of their day, which can still be ahead of now
  const diffMs = Math.max(0, now.getTime() - past.getTime());
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);
  const diffMonths = Math.floor(diffDays / 30);
  const diffYears = Math.floor(diffDays / 365);

  if (diffSeconds < 60) {
    return diffSeconds < 5 ? "Vừa xong" : `${diffSeconds} giây trước`;
  } else if (diffMinutes < 60) {
    return `${diffMinutes} phút trước`;
  } else if (diffHours < 24) {
    return `${diffHours} giờ trước`;
  } else if (diffDays < 30) {
    return `${diffDays} ngày trước`;
  } else if (diffMonths < 12) {
    return `${diffMonths} tháng trước`;
  } else {
    return `${diffYears} năm trước`;
  }
}

/**
 * Format ngày tháng năm theo định dạng Việt Nam
 */
export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString("vi-VN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * Format ngày giờ đầy đủ
 */
export function formatDateTime(date: string | Date): string {
  return new Date(date).toLocaleString("vi-VN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
