export interface User {
  id: number;
  name: string;
  phone: string;
  avatar: string;
  [key: string]: any; // 允许添加其他属性
}