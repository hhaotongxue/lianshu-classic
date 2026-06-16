/**
 * UUIDv7 生成器
 * UUIDv7 是一种基于时间戳的 UUID,具有以下特点:
 * 1. 时间有序性: 前48位是Unix时间戳(毫秒),保证按时间排序
 * 2. 唯一性: 后面的位包含随机数,保证唯一性
 * 3. 兼容性: 符合 RFC 4122 标准
 *
 * 格式: xxxxxxxx-xxxx-7xxx-xxxx-xxxxxxxxxxxx
 */

/**
 * 生成 UUIDv7
 * @returns UUIDv7 字符串
 */
export function generateUUIDv7(): string {
  // 获取当前时间戳(毫秒)
  const timestamp = Date.now()

  // 生成随机数
  const randomBytes = new Uint8Array(10)
  crypto.getRandomValues(randomBytes)

  // 构建 UUID 的各个部分
  // 前48位: 时间戳
  const timestampHex = timestamp.toString(16).padStart(12, '0')

  // 第49-60位: 随机数的前12位
  const rand1 = ((randomBytes[0] & 0x0f) << 8 | randomBytes[1]).toString(16).padStart(3, '0')

  // 第61-64位: 版本号 7
  const version = '7'

  // 第65-66位: 变体 (10) + 第67-80位: 随机数
  const rand2 = ((randomBytes[2] & 0x3f | 0x80) << 8 | randomBytes[3]).toString(16).padStart(4, '0')

  // 第81-128位: 剩余随机数
  const rand3 = Array.from(randomBytes.slice(4, 10))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')

  // 组装 UUID: xxxxxxxx-xxxx-7xxx-xxxx-xxxxxxxxxxxx
  return `${timestampHex.slice(0, 8)}-${timestampHex.slice(8, 12)}-${version}${rand1}-${rand2}-${rand3}`
}

/**
 * 从 UUIDv7 中提取时间戳
 * @param uuidv7 UUIDv7 字符串
 * @returns Unix时间戳(毫秒)
 */
export function extractTimestamp(uuidv7: string): number {
  // 移除连字符
  const hex = uuidv7.replace(/-/g, '')
  // 提取前12个十六进制字符(48位)
  const timestampHex = hex.slice(0, 12)
  return parseInt(timestampHex, 16)
}

/**
 * 验证是否为有效的 UUIDv7
 * @param uuidStr UUID 字符串
 * @returns 是否为有效的 UUIDv7
 */
export function isValidUUIDv7(uuidStr: string): boolean {
  // UUID格式验证
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(uuidStr)
}
