import { defineStore } from 'pinia';
import { ref } from 'vue';
import { getCheckInDailyListAPI } from '@/api/trajectory/check-in/checkInApi';
import { initTodayCheckInList } from '@/core/data/db/check-in-daily-repository';
import { emit, listen } from '@tauri-apps/api/event';
import { getCurrentDate } from '@/core/utils/dateUtils';

// 跨窗口事件名
const EVENT_GUARDIAN_SHOW = 'quest-guardian:show';
const EVENT_GUARDIAN_CLOSE = 'quest-guardian:close';

const DEFAULT_QUOTES = [
  "成为极境，勇敢一次，相信自己"
];

// 四种清新色系
export interface ThemeColors {
  name: string;
  primary: string;       // 主色 (按钮、图标)
  primaryHover: string;  // 按钮 hover
  // 浅色模式
  primaryLight: string;  // 极浅底色 (overlay 背景)
  quoteBg: string;       // 寄语卡片背景
  quoteBorder: string;   // 寄语卡片边框
  quoteText: string;     // 寄语文字
  iconShadow: string;    // 图标投影
  btnShadow: string;     // 按钮阴影
  btnShadowHover: string;
  bgGlow: string;        // 背景径向光
  // 暗色模式
  darkOverlay: string;       // 暗色遮罩背景
  darkModalBg: string;       // 暗色弹窗背景
  darkModalBorder: string;   // 暗色弹窗边框
  darkQuoteBg: string;       // 暗色寄语卡片背景
  darkQuoteBorder: string;   // 暗色寄语卡边框
  darkQuoteText: string;     // 暗色寄语文字
  darkQuoteIconBg: string;   // 暗色引号图标背景
  darkBgGlow: string;        // 暗色背景径向光
}

const COLOR_THEMES: ThemeColors[] = [
  {
    name: 'green',
    primary: '#10b981',
    primaryHover: '#059669',
    primaryLight: 'rgba(240, 253, 244, 0.75)',
    quoteBg: 'rgba(236, 253, 245, 0.5)',
    quoteBorder: 'rgba(16, 185, 129, 0.3)',
    quoteText: '#059669',
    iconShadow: 'rgba(16, 185, 129, 0.2)',
    btnShadow: 'rgba(16, 185, 129, 0.3)',
    btnShadowHover: 'rgba(16, 185, 129, 0.4)',
    bgGlow: 'rgba(16, 185, 129, 0.08)',
    darkOverlay: 'rgba(10, 20, 18, 0.88)',
    darkModalBg: 'rgba(20, 30, 28, 0.95)',
    darkModalBorder: 'rgba(16, 185, 129, 0.15)',
    darkQuoteBg: 'rgba(16, 185, 129, 0.08)',
    darkQuoteBorder: 'rgba(16, 185, 129, 0.2)',
    darkQuoteText: '#34d399',
    darkQuoteIconBg: 'rgba(20, 30, 28, 1)',
    darkBgGlow: 'rgba(16, 185, 129, 0.06)',
  },
  {
    name: 'orange',
    primary: '#f97316',
    primaryHover: '#ea580c',
    primaryLight: 'rgba(255, 247, 237, 0.75)',
    quoteBg: 'rgba(255, 237, 213, 0.45)',
    quoteBorder: 'rgba(249, 115, 22, 0.3)',
    quoteText: '#c2410c',
    iconShadow: 'rgba(249, 115, 22, 0.2)',
    btnShadow: 'rgba(249, 115, 22, 0.3)',
    btnShadowHover: 'rgba(249, 115, 22, 0.4)',
    bgGlow: 'rgba(249, 115, 22, 0.08)',
    darkOverlay: 'rgba(20, 15, 10, 0.88)',
    darkModalBg: 'rgba(30, 22, 16, 0.95)',
    darkModalBorder: 'rgba(249, 115, 22, 0.15)',
    darkQuoteBg: 'rgba(249, 115, 22, 0.08)',
    darkQuoteBorder: 'rgba(249, 115, 22, 0.2)',
    darkQuoteText: '#fb923c',
    darkQuoteIconBg: 'rgba(30, 22, 16, 1)',
    darkBgGlow: 'rgba(249, 115, 22, 0.06)',
  },
  {
    name: 'blue',
    primary: '#3b82f6',
    primaryHover: '#2563eb',
    primaryLight: 'rgba(239, 246, 255, 0.75)',
    quoteBg: 'rgba(219, 234, 254, 0.45)',
    quoteBorder: 'rgba(59, 130, 246, 0.3)',
    quoteText: '#1d4ed8',
    iconShadow: 'rgba(59, 130, 246, 0.2)',
    btnShadow: 'rgba(59, 130, 246, 0.3)',
    btnShadowHover: 'rgba(59, 130, 246, 0.4)',
    bgGlow: 'rgba(59, 130, 246, 0.08)',
    darkOverlay: 'rgba(10, 15, 25, 0.88)',
    darkModalBg: 'rgba(16, 22, 36, 0.95)',
    darkModalBorder: 'rgba(59, 130, 246, 0.15)',
    darkQuoteBg: 'rgba(59, 130, 246, 0.08)',
    darkQuoteBorder: 'rgba(59, 130, 246, 0.2)',
    darkQuoteText: '#60a5fa',
    darkQuoteIconBg: 'rgba(16, 22, 36, 1)',
    darkBgGlow: 'rgba(59, 130, 246, 0.06)',
  },
  {
    name: 'purple',
    primary: '#8b5cf6',
    primaryHover: '#7c3aed',
    primaryLight: 'rgba(245, 243, 255, 0.75)',
    quoteBg: 'rgba(237, 233, 254, 0.45)',
    quoteBorder: 'rgba(139, 92, 246, 0.3)',
    quoteText: '#6d28d9',
    iconShadow: 'rgba(139, 92, 246, 0.2)',
    btnShadow: 'rgba(139, 92, 246, 0.3)',
    btnShadowHover: 'rgba(139, 92, 246, 0.4)',
    bgGlow: 'rgba(139, 92, 246, 0.08)',
    darkOverlay: 'rgba(15, 10, 25, 0.88)',
    darkModalBg: 'rgba(22, 16, 36, 0.95)',
    darkModalBorder: 'rgba(139, 92, 246, 0.15)',
    darkQuoteBg: 'rgba(139, 92, 246, 0.08)',
    darkQuoteBorder: 'rgba(139, 92, 246, 0.2)',
    darkQuoteText: '#a78bfa',
    darkQuoteIconBg: 'rgba(22, 16, 36, 1)',
    darkBgGlow: 'rgba(139, 92, 246, 0.06)',
  }
];

// 模块级变量：避免 HMR 重建 store 时丢失旧的 timer ID
let _guardianTimerId: number | null = null;

export const useQuestGuardianStore = defineStore('questGuardian', () => {
  // State
  const isEnabled = ref(localStorage.getItem('questGuardianEnabled') === 'true');
  const intervalMinutes = ref(Number(localStorage.getItem('questGuardianInterval')) || 30);
  
  const savedQuotesJSON = localStorage.getItem('questGuardianQuotes');
  const quotes = ref<string[]>(savedQuotesJSON ? JSON.parse(savedQuotesJSON) : [...DEFAULT_QUOTES]);
  
  const showModal = ref(false);
  const currentQuote = ref("");
  const currentTheme = ref<ThemeColors>(COLOR_THEMES[0]);
  
  // 这两个变量暂时保留以防其他地方依赖，但在新的UI中不再显示
  const doneCount = ref(0);
  const totalCount = ref(0);

  let eventUnlisten: (() => void) | null = null;

  // Actions
  const saveSettings = () => {
    localStorage.setItem('questGuardianEnabled', String(isEnabled.value));
    localStorage.setItem('questGuardianInterval', String(intervalMinutes.value));
    localStorage.setItem('questGuardianQuotes', JSON.stringify(quotes.value));
    if (isEnabled.value) {
      startGuardian();
    } else {
      stopGuardian();
    }
  };

  const setEnabled = (enabled: boolean) => {
    isEnabled.value = enabled;
    saveSettings();
  };

  const setIntervalMinutes = (minutes: number) => {
    intervalMinutes.value = minutes;
    saveSettings();
  };
  
  const setQuotes = (newQuotes: string[]) => {
    quotes.value = newQuotes;
    saveSettings();
  };
  
  const pickRandomQuote = () => {
    if (quotes.value.length === 0) {
      currentQuote.value = "静下心来，继续前行。";
      return;
    }
    const randomIndex = Math.floor(Math.random() * quotes.value.length);
    currentQuote.value = quotes.value[randomIndex];
  };
  
  const pickRandomTheme = () => {
    const randomIndex = Math.floor(Math.random() * COLOR_THEMES.length);
    currentTheme.value = COLOR_THEMES[randomIndex];
  };

  const closeModal = async () => {
    // 广播关闭事件到所有窗口（包括自身的 listener 也会收到）
    try {
      await emit(EVENT_GUARDIAN_CLOSE);
    } catch (e) {
      // 非 Tauri 环境：直接本地关闭
      showModal.value = false;
      // 确切记录刚刚关闭弹窗的时间戳
      localStorage.setItem('questGuardianLastCloseTime', Date.now().toString());
      // 关闭后重新开始计时
      scheduleNextCheck();
    }
  };

  const checkQuestStatus = async () => {
    // 【拦截器 1】如果当前弹窗已经在脸上，直接无视并拦截任何幽灵定时器
    if (showModal.value) {
      console.log(`[主线守护] 拦截：由于当前弹窗已经在显示中，废弃本次多余的定时判定。`);
      return;
    }

    // 强制从 localStorage 刷新最新的开关状态和时间（解决多窗口/多页面数据不同步问题）
    const freshEnabled = localStorage.getItem('questGuardianEnabled') === 'true';
    const freshInterval = Number(localStorage.getItem('questGuardianInterval')) || 30;
    
    console.log(`[主线守护] --- 开始判定是否弹窗 ---`);
    console.log(`[主线守护] 当前时间: ${new Date().toLocaleTimeString()}`);
    console.log(`[主线守护] 当前内存开关: ${isEnabled.value}, 本地存储开关: ${freshEnabled}`);
    console.log(`[主线守护] 设定检查间隔: ${freshInterval} 分钟`);

    if (!freshEnabled) {
      console.log('[主线守护] 判定结果: 取消弹窗 (总体开关已关闭)');
      if (isEnabled.value !== freshEnabled) {
        isEnabled.value = freshEnabled; // 同步状态
        stopGuardian();
      }
      return;
    }

    // 防抖：依据【上一次关闭弹窗的时间】来计算
    const lastCloseTimeStr = localStorage.getItem('questGuardianLastCloseTime');
    // 如果没有关闭记录，默认给个过去的时间
    const lastCloseTime = lastCloseTimeStr ? parseInt(lastCloseTimeStr) : 0;
    const now = Date.now();
    const elapsedMinutes = (now - lastCloseTime) / (1000 * 60);
    
    // 允许有一定的时间误差（如提前一点点触发防抖），防止定时器抖动被拦截，设置一个最小间隔
    const minInterval = Math.max(0.1, freshInterval * 0.8);

    if (elapsedMinutes < minInterval) {
      console.log(`[主线守护] 判定结果: 取消弹窗 (距离上一次【关闭弹窗】太近。距今已过 ${elapsedMinutes.toFixed(2)} 分钟，要求至少间隔 ${minInterval.toFixed(2)} 分钟)`);
      return;
    }

    try {
      const today = getCurrentDate();
      await initTodayCheckInList(today);
      const response = await getCheckInDailyListAPI({
        beginTime: today,
        endTime: today
      });
      
      if (!response || !response.data) {
        return;
      }
      
      const checkInList = response.data.filter((item: any) => item.enabled);
      totalCount.value = checkInList.length;
      doneCount.value = checkInList.filter((item: any) => item.done).length;

      // 如果有主线任务且未全部完成，触发弹窗
      if (totalCount.value > 0 && doneCount.value < totalCount.value) {
        console.log(`[主线守护] 打卡率: ${doneCount.value}/${totalCount.value} (未全部完成) -> 判定结果: 准备全局弹窗提示去打卡！`);
        
        pickRandomQuote();
        pickRandomTheme();
        // 通过事件广播到所有窗口（自身的 listener 也会收到并设置 showModal）
        try {
          await emit(EVENT_GUARDIAN_SHOW, {
            quote: currentQuote.value,
            theme: currentTheme.value
          });
        } catch (e) {
          // 非 Tauri 环境：直接本地显示
          showModal.value = true;
        }
      } else {
        console.log(`[主线守护] 打卡率: ${doneCount.value}/${totalCount.value} (已全部完成或无任务) -> 判定结果: 取消弹窗，继续修炼`);
        showModal.value = false;
      }
    } catch (error) {
      console.error('主线守护检查失败:', error);
    }
  };

  // 安排下一次检查（从当前时刻起等待完整间隔）
  const scheduleNextCheck = () => {
    if (_guardianTimerId !== null) {
      clearTimeout(_guardianTimerId);
      _guardianTimerId = null;
    }
    
    // 强制同步本地存储，防止其他窗口修改被盖掉
    const freshEnabled = localStorage.getItem('questGuardianEnabled') === 'true';
    const freshIntervalStr = localStorage.getItem('questGuardianInterval');
    if (freshIntervalStr) {
      intervalMinutes.value = Number(freshIntervalStr);
    }
    if (isEnabled.value !== freshEnabled) {
      isEnabled.value = freshEnabled;
    }

    if (!isEnabled.value) {
      console.log(`[主线守护] 未开启设置，不安排新的检查。`);
      return;
    }

    const nextTime = new Date(Date.now() + intervalMinutes.value * 60 * 1000).toLocaleTimeString();
    console.log(`[主线守护] 开始新一轮倒计时，下次检查时间: ${nextTime} (间隔 ${intervalMinutes.value} 分钟)`);
    
    _guardianTimerId = window.setTimeout(() => {
      _guardianTimerId = null;
      checkQuestStatus();
      // 如果弹窗没有触发（任务已全部完成），继续安排下一次
      if (!showModal.value) {
        scheduleNextCheck();
      }
      // 如果弹窗触发了，等关闭后再安排（在 closeModal / EVENT_GUARDIAN_CLOSE 中处理）
    }, intervalMinutes.value * 60 * 1000);
  };

  const startGuardian = () => {
    stopGuardian(); // 清理旧的
    if (isEnabled.value) {
      scheduleNextCheck();
    }
  };

  const stopGuardian = () => {
    if (_guardianTimerId !== null) {
      clearTimeout(_guardianTimerId);
      _guardianTimerId = null;
    }
    showModal.value = false;
  };

  // 初始化：设置跨窗口事件监听 + 仅主窗口启动定时器
  const init = async () => {
    // 所有窗口都监听 show/close 事件
    try {
      const unlistenShow = await listen<{ quote: string; theme: ThemeColors }>(EVENT_GUARDIAN_SHOW, (event) => {
        currentQuote.value = event.payload.quote;
        currentTheme.value = event.payload.theme;
        showModal.value = true;
      });
      const unlistenClose = await listen(EVENT_GUARDIAN_CLOSE, () => {
        showModal.value = false;
        // 确切记录刚刚关闭弹窗的时间戳
        localStorage.setItem('questGuardianLastCloseTime', Date.now().toString());
        // 弹窗关闭后，重新开始计时
        const isPopout = window.location.hash.includes('popout=true');
        if (!isPopout) {
          scheduleNextCheck();
        }
      });
      eventUnlisten = () => {
        unlistenShow();
        unlistenClose();
      };
    } catch (e) {
      // 非 Tauri 环境忽略
    }

    // 仅非弹出窗口（主窗口）启动定时检查（特指独立工具窗口，如托盘或AI小窗不需独立运行定时器）
    const isPopoutOrTray = window.location.hash.includes('popout=true') || window.location.hash.includes('tray-popup');
    if (isEnabled.value && !isPopoutOrTray) {
      startGuardian();
    }
  };

  return {
    isEnabled,
    intervalMinutes,
    quotes,
    showModal,
    currentQuote,
    currentTheme,
    doneCount,
    totalCount,
    setEnabled,
    setIntervalMinutes,
    setQuotes,
    closeModal,
    checkQuestStatus,
    init,
    startGuardian,
    stopGuardian
  };
});
