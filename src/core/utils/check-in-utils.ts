import type { CheckInType, CheckInItem, CheckInRecord } from '@/core/types/check-in.ts';
import { CheckInType as CheckInTypeEnum } from '@/core/enums/checkIn/CheckInType';

export function getTypeText(type: CheckInType): string {
  const typeMap: Record<CheckInType, string> = {
    'lian-ti': '炼体',
    'lian-shu': '炼技',
    'lian-shen': '炼神'
  };
  return typeMap[type];
}

/**
 * 判断某个打卡设置在某一天是否需要打卡
 * @param checkIn 打卡设置对象
 * @param dateStr 日期字符串 (YYYY-MM-DD)
 * @returns 是否需要打卡
 */
export function isDateTask(checkIn: {
  checkInType?: string | null;
  numbers?: number[];
  beginTime?: string | null;
  endTime?: string | null;
}, dateStr: string): boolean {
  const targetDate = new Date(dateStr);

  // 检查是否在时间范围内
  if (checkIn.beginTime) {
    const beginDate = new Date(checkIn.beginTime);
    if (targetDate < beginDate) {
      return false;
    }
  }

  if (checkIn.endTime) {
    const endDate = new Date(checkIn.endTime);
    if (targetDate > endDate) {
      return false;
    }
  }

  // 灵活打卡（随心打卡）：在时间范围内就需要打卡
  if (checkIn.checkInType === CheckInTypeEnum.AS_WISH.value) {
    return true;
  }

  // 固定打卡（强制打卡）：检查是否在指定的星期几
  if (checkIn.checkInType === CheckInTypeEnum.AS_FORCE.value) {
    const dayOfWeek = targetDate.getDay(); // 0=Sunday, 1=Monday, ..., 6=Saturday
    const adjustedDay = dayOfWeek === 0 ? 7 : dayOfWeek; // 转换为1-7 (1=Monday, 7=Sunday)
    return checkIn.numbers?.includes(adjustedDay) ?? false;
  }

  // 默认返回 false
  return false;
}

export function formatDate(date: Date): string {
  return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
}

// 生成模拟历史记录数据
export function generateHistory(checkInId: number): CheckInRecord[] {
  const records: CheckInRecord[] = [];
  const today = new Date();

  for (let i = 0; i < 14; i++) {
    const date = new Date();
    date.setDate(today.getDate() - i);

    // 随机决定是否完成
    const completed = Math.random() > 0.3;

    records.push({
      id: i + 1,
      checkInId,
      date,
      completed,
      completedTime: completed ? `${Math.floor(Math.random() * 12 + 8)}:${Math.floor(Math.random() * 60).toString().padStart(2, '0')}` : null,
      note: completed ? '按时完成打卡任务' : null
    });
  }

  return records;
}

// 模拟数据
export const mockCheckInItems: CheckInItem[] = [
  {
    id: 1,
    title: "每日跑步",
    description: "每天跑步5公里，保持身体健康",
    richContent: "<p>每天跑步5公里，保持身体健康</p>",
    type: "lian-ti",
    checkInType: "flexible",
    selectedDays: [],
    importance: 5,
    habitScore: 8,
    completed: false,
    completedAt: null,
    reminder: true,
    reminderHour: 7,
    reminderMinute: 0
  },
  {
    id: 2,
    title: "学习编程",
    description: "每周三天学习Vue.js和TypeScript",
    richContent: "<p>每周三天学习Vue.js和TypeScript</p><p><strong>重点内容</strong>:</p><ul><li>组件开发</li><li>TypeScript类型</li><li>状态管理</li></ul>",
    type: "lian-shu",
    checkInType: "fixed",
    selectedDays: [1, 3, 5],
    importance: 4,
    habitScore: 7,
    completed: false,
    completedAt: null,
    reminder: false,
    reminderHour: 9,
    reminderMinute: 0
  },
  {
    id: 3,
    title: "冥想练习",
    description: "每天早晚各冥想15分钟",
    richContent: "<h1>冥想计划</h1><p>每天早晚各冥想15分钟，提升专注力和心灵平静。</p><h2>步骤</h2><ol><li>找一个安静的地方</li><li>采用舒适的坐姿</li><li>专注于呼吸</li><li>保持15分钟</li></ol>",
    type: "lian-shen",
    checkInType: "flexible",
    selectedDays: [],
    importance: 3,
    habitScore: 6,
    completed: false,
    completedAt: null,
    reminder: true,
    reminderHour: 20,
    reminderMinute: 0
  }
];
