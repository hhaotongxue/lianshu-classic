import type { CultivateTypeValue } from '../enums';
import type { CheckInTypeValue } from '../enums';

export type CheckInType = CultivateTypeValue;
export type CheckInFrequency = CheckInTypeValue;

export interface CheckInItem {
  id: number;
  title: string;
  description: string;
  richContent: string;
  type: CheckInType;
  checkInType: CheckInFrequency;
  selectedDays: number[];
  importance: number;
  habitScore: number;
  completed: boolean;
  completedAt: Date | null;
  reminder: boolean;
  reminderHour: number;
  reminderMinute: number;
}

export interface CheckInRecord {
  id: number;
  checkInId: number;
  date: Date;
  completed: boolean;
  completedTime: string | null;
  note: string | null;
}

export interface CalendarDay {
  date: Date | null;
  checkedIn: boolean;
  isToday: boolean;
}

export interface FormData {
  id: number;
  title: string;
  description: string;
  richContent: string;
  type: CheckInType;
  checkInType: CheckInFrequency;
  selectedDays: number[];
  reminder: boolean;
  reminderHour: number;
  reminderMinute: number;
}
