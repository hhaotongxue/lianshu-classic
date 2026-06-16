/**
 * 打卡状态枚举
 * 用于判断打卡是否在生效范围内
 */
export const CheckInStatus = {
  IN_PROGRESS: { value: "IN_PROGRESS", name: "进行中" },
  ENDED: { value: "ENDED", name: "已结束" },
  NOT_STARTED: { value: "NOT_STARTED", name: "未开始" },
  PAUSED: { value: "PAUSED", name: "已暂停" },
} as const;

export type CheckInStatusKey = keyof typeof CheckInStatus;
export type CheckInStatusValue = typeof CheckInStatus[CheckInStatusKey]["value"];

/**
 * 根据value获取枚举项
 */
export function getCheckInStatusByValue(value: string) {
  return Object.values(CheckInStatus).find(item => item.value === value);
}

/**
 * 计算打卡状态
 * @param beginTime 开始时间
 * @param endTime 结束时间
 * @param currentDate 当前日期（可选，默认为今天）
 * @returns 打卡状态
 */
export function calculateCheckInStatus(
  beginTime: string | null | undefined,
  endTime: string | null | undefined,
  currentDate?: Date
): CheckInStatusValue {
  const now = currentDate || new Date();
  now.setHours(0, 0, 0, 0); // 重置时间为当天0点，只比较日期

  // 如果没有设置开始和结束时间，视为进行中
  if (!beginTime && !endTime) {
    return CheckInStatus.IN_PROGRESS.value;
  }

  // 解析开始时间和结束时间
  const begin = beginTime ? new Date(beginTime) : null;
  const end = endTime ? new Date(endTime) : null;

  if (begin) {
    begin.setHours(0, 0, 0, 0);
  }
  if (end) {
    end.setHours(0, 0, 0, 0);
  }

  // 判断是否已开始
  const hasStarted = !begin || now >= begin;
  // 判断是否已结束
  const hasEnded = end && now > end;

  if (hasEnded) {
    return CheckInStatus.ENDED.value;
  } else if (!hasStarted) {
    return CheckInStatus.NOT_STARTED.value;
  } else {
    return CheckInStatus.IN_PROGRESS.value;
  }
}
