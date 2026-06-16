/**
 * 全局确认对话框工具函数
 */

interface ConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'warning' | 'danger' | 'info';
  onConfirm?: () => void | Promise<void>;
  onCancel?: () => void;
}

/**
 * 显示确认对话框
 */
export const showConfirm = (options: ConfirmOptions): Promise<boolean> => {
  return new Promise((resolve) => {
    const {
      title = '确认操作',
      message,
      confirmText = '确定',
      cancelText = '取消',
      type = 'warning'
    } = options;

    // 创建遮罩层
    const overlay = document.createElement('div');
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      backdrop-filter: blur(2px);
      animation: fade-in 0.2s ease-out;
    `;

    // 创建对话框
    const dialog = document.createElement('div');
    dialog.style.cssText = `
      background: white;
      border-radius: 12px;
      padding: 24px;
      max-width: 400px;
      width: 90%;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
      animation: scale-in 0.2s ease-out;
    `;

    // 获取类型对应的颜色
    let iconColor = '#F59E0B'; // warning
    let iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`;

    if (type === 'danger') {
      iconColor = '#EF4444';
      iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
    } else if (type === 'info') {
      iconColor = '#3B82F6';
      iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
    }

    dialog.innerHTML = `
      <div style="display: flex; gap: 16px; margin-bottom: 20px;">
        <div style="color: ${iconColor}; flex-shrink: 0;">
          ${iconSvg}
        </div>
        <div style="flex: 1;">
          <h3 style="margin: 0 0 8px 0; font-size: 18px; font-weight: 600; color: #1F2937;">${title}</h3>
          <p style="margin: 0; font-size: 14px; color: #6B7280; line-height: 1.5;">${message}</p>
        </div>
      </div>
      <div style="display: flex; gap: 12px; justify-content: flex-end;">
        <button class="confirm-cancel-btn" style="
          padding: 8px 16px;
          border: 1px solid #E5E7EB;
          background: white;
          color: #374151;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
        ">${cancelText}</button>
        <button class="confirm-ok-btn" style="
          padding: 8px 16px;
          border: none;
          background: ${type === 'danger' ? '#EF4444' : '#3B82F6'};
          color: white;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
        ">${confirmText}</button>
      </div>
    `;

    // 添加动画样式
    if (!document.getElementById('confirm-dialog-styles')) {
      const styleEl = document.createElement('style');
      styleEl.id = 'confirm-dialog-styles';
      styleEl.textContent = `
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scale-in {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        .confirm-cancel-btn:hover {
          background: #F9FAFB !important;
          border-color: #D1D5DB !important;
        }
        .confirm-ok-btn:hover {
          opacity: 0.9 !important;
          transform: translateY(-1px);
        }
      `;
      document.head.appendChild(styleEl);
    }

    overlay.appendChild(dialog);
    document.body.appendChild(overlay);

    // 处理确定按钮
    const confirmBtn = dialog.querySelector('.confirm-ok-btn') as HTMLButtonElement;
    const cancelBtn = dialog.querySelector('.confirm-cancel-btn') as HTMLButtonElement;

    const cleanup = () => {
      overlay.style.animation = 'fade-in 0.2s ease-out reverse';
      setTimeout(() => {
        document.body.removeChild(overlay);
      }, 200);
    };

    confirmBtn.onclick = async () => {
      cleanup();
      if (options.onConfirm) {
        await options.onConfirm();
      }
      resolve(true);
    };

    cancelBtn.onclick = () => {
      cleanup();
      if (options.onCancel) {
        options.onCancel();
      }
      resolve(false);
    };

    // 点击遮罩层关闭
    overlay.onclick = (e) => {
      if (e.target === overlay) {
        cleanup();
        if (options.onCancel) {
          options.onCancel();
        }
        resolve(false);
      }
    };

    // ESC 键关闭
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cleanup();
        document.removeEventListener('keydown', handleEsc);
        if (options.onCancel) {
          options.onCancel();
        }
        resolve(false);
      }
    };
    document.addEventListener('keydown', handleEsc);
  });
};

// 危险操作确认（红色按钮）
export const confirmDanger = (message: string, title = '确认删除'): Promise<boolean> => {
  return showConfirm({
    title,
    message,
    type: 'danger',
    confirmText: '删除',
    cancelText: '取消'
  });
};

// 警告确认（黄色图标）
export const confirmWarning = (message: string, title = '确认操作'): Promise<boolean> => {
  return showConfirm({
    title,
    message,
    type: 'warning',
    confirmText: '确定',
    cancelText: '取消'
  });
};

// 默认导出
export default {
  show: showConfirm,
  danger: confirmDanger,
  warning: confirmWarning
};
