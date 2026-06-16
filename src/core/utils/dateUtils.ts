/**
 * 时间工具函数
 *
 * 原理：系统时区已经是北京时间，直接使用本地时间即可，无需转换
 */

/**
 * 获取当前本地时间字符串（用于数据库存储）
 * 替代 new Date().toISOString()
 *
 * 区别：
 * - toISOString() 返回 UTC 时间：'2024-01-30T10:30:00.000Z' (比北京时间晚8小时)
 * - 本函数返回本地时间：'2024-01-30T18:30:00' (直接就是北京时间)
 *
 * @returns 格式：'2024-01-30T18:30:00'
 */
export function getCurrentDateTime(): string {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
}

/**
 * 格式化日期时间
 */
export function formatDateTime(
  dateString: string | null | undefined,
  format: 'datetime' | 'date' | 'time' = 'datetime'
): string {
  if (!dateString) return '';

  try {
    const parts = dateString.split(' ');
    const datePart = parts[0];
    const timePart = parts[1] || '00:00:00';

    switch (format) {
      case 'date':
        return datePart;
      case 'time':
        return timePart;
      case 'datetime':
      default:
        return `${datePart} ${timePart}`;
    }
  } catch (error) {
    return dateString;
  }
}

/**
 * 获取当前日期（YYYY-MM-DD）
 */
export function getCurrentDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// ============ 兼容旧代码的别名 ============
export const getBeijingTimeISO = getCurrentDateTime;
export const formatBeijingTime = formatDateTime;
export const getTodayBeijing = getCurrentDate;

// 这两个函数现在不需要做任何转换，直接返回原数据
export function convertTimestampsToBeijing<T>(obj: T): T {
  return obj;
}

export function convertTimestampsArrayToBeijing<T>(arr: T[]): T[] {
  return arr;
}

/**
 * 获取当前时间戳（毫秒）
 */
export function getTimestamp(): number {
  return Date.now();
}
