/**
 * 全局消息工具函数
 * 提供弹窗内的内联消息提示功能
 */

// 消息类型
type MessageType = 'success' | 'error' | 'warning' | 'info';

// 消息选项
interface MessageOptions {
  duration?: number;   // 消息显示时间，默认成功2秒，其他3秒
  container?: string;  // 消息容器选择器，默认为body
  width?: string;      // 消息宽度，默认为450px
  zIndex?: number;     // 消息z-index，默认为9999999（确保在所有弹窗之上）
}

/**
 * 显示内联消息
 * @param message 消息内容
 * @param type 消息类型
 * @param options 消息选项
 * @returns 是否成功显示
 */
export const showMessage = (
  message: string, 
  type: MessageType = 'info', 
  options: MessageOptions = {}
): boolean => {
  // 默认选项
  const defaultOptions: Required<MessageOptions> = {
    duration: type === 'success' ? 2000 : 3000,
    container: 'body',
    width: '450px',
    zIndex: 9999999
  };
  
  // 合并选项
  const mergedOptions = { ...defaultOptions, ...options };
  
  // 创建消息元素
  const messageEl = document.createElement('div');
  messageEl.className = `inline-message ${type}`;
  messageEl.style.minWidth = mergedOptions.width;
  messageEl.style.zIndex = `${mergedOptions.zIndex}`;
  
  // 准备图标
  let iconSvg = '';
  switch (type) {
    case 'success':
      iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="inline-message-icon"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`;
      break;
    case 'error':
      iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="inline-message-icon"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`;
      break;
    case 'warning':
      iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="inline-message-icon"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`;
      break;
    case 'info':
      iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="inline-message-icon"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
      break;
  }
  
  // 设置消息内容
  messageEl.innerHTML = `
    ${iconSvg}
    <span class="inline-message-text">${message}</span>
  `;
  
  // 设置消息样式
  messageEl.style.position = 'absolute';
  messageEl.style.top = '60px';
  messageEl.style.left = '50%';
  messageEl.style.transform = 'translateX(-50%)';
  messageEl.style.padding = '16px 24px';
  messageEl.style.borderRadius = '8px';
  messageEl.style.display = 'flex';
  messageEl.style.alignItems = 'center';
  messageEl.style.gap = '12px';
  messageEl.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.15)';
  messageEl.style.animation = 'message-slide-down 0.3s ease-in-out';
  messageEl.style.backdropFilter = 'blur(4px)';
  messageEl.style.maxWidth = '95%';
  
  // 设置样式根据类型
  switch (type) {
    case 'success':
      messageEl.style.backgroundColor = 'rgba(16, 185, 129, 0.12)';
      messageEl.style.borderColor = 'rgba(16, 185, 129, 0.3)';
      messageEl.style.color = '#0d9268';
      break;
    case 'error':
      messageEl.style.backgroundColor = 'rgba(239, 68, 68, 0.12)';
      messageEl.style.borderColor = 'rgba(239, 68, 68, 0.3)';
      messageEl.style.color = '#dc2626';
      break;
    case 'warning':
      messageEl.style.backgroundColor = 'rgba(245, 158, 11, 0.12)';
      messageEl.style.borderColor = 'rgba(245, 158, 11, 0.3)';
      messageEl.style.color = '#d97706';
      break;
    case 'info':
      messageEl.style.backgroundColor = 'rgba(59, 130, 246, 0.12)';
      messageEl.style.borderColor = 'rgba(59, 130, 246, 0.3)';
      messageEl.style.color = '#2563eb';
      break;
  }
  
  // 添加样式到文档头
  if (!document.getElementById('inline-message-styles')) {
    const styleEl = document.createElement('style');
    styleEl.id = 'inline-message-styles';
    styleEl.textContent = `
      @keyframes message-slide-down {
        from {
          opacity: 0;
          transform: translateX(-50%) translateY(-10px);
        }
        to {
          opacity: 1;
          transform: translateX(-50%) translateY(0);
        }
      }
      
      .inline-message.fade-out {
        opacity: 0;
        transform: translateX(-50%) translateY(-10px);
        transition: opacity 0.3s, transform 0.3s;
      }
      
      .inline-message-icon {
        width: 24px;
        height: 24px;
        flex-shrink: 0;
      }
      
      .inline-message-text {
        font-size: 16px;
        line-height: 1.5;
        font-weight: 500;
      }
    `;
    document.head.appendChild(styleEl);
  }
  
  // 查找容器
  const container = document.querySelector(mergedOptions.container);
  if (!container) {
    console.error(`容器 ${mergedOptions.container} 不存在`);
    return false;
  }
  
  // 如果容器是相对定位的元素，则调整消息位置
  const containerPosition = window.getComputedStyle(container).position;
  if (containerPosition !== 'static') {
    messageEl.style.position = 'absolute';
  } else {
    messageEl.style.position = 'fixed';
  }
  
  // 添加到容器
  container.appendChild(messageEl);
  
  // 定时移除提示
  setTimeout(() => {
    messageEl.classList.add('fade-out');
    setTimeout(() => {
      container.removeChild(messageEl);
    }, 300);
  }, mergedOptions.duration);
  
  return true;
};

// 快捷方法
export const successMessage = (message: string, options?: MessageOptions) => 
  showMessage(message, 'success', options);

export const errorMessage = (message: string, options?: MessageOptions) => 
  showMessage(message, 'error', options);

export const warningMessage = (message: string, options?: MessageOptions) => 
  showMessage(message, 'warning', options);

export const infoMessage = (message: string, options?: MessageOptions) => 
  showMessage(message, 'info', options);

// 默认导出
export default {
  show: showMessage,
  success: successMessage,
  error: errorMessage,
  warning: warningMessage,
  info: infoMessage
}; 