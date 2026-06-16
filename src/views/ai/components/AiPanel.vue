<template>
  <!-- AI面板 - 支持展开模式 -->
  <div class="ai-panel" :class="{ 'open': isOpen, 'modal-mode': displayMode === 'modal', 'sidebar-mode': displayMode === 'sidebar', 'main-mode': displayMode === 'main', 'expanded': isExpanded }">
    <!-- 简化的面板头部 - 只有操作按钮 -->
    <div class="panel-header" v-if="!isExpanded">
      <div class="header-spacer"></div>
      <div class="header-actions">
        <!-- 历史记录按钮 -->
        <button class="icon-button" @click="toggleHistoryPopup" title="历史记录">
          <Clock :size="18" />
        </button>
        <!-- 新对话按钮 -->
        <button class="icon-button" title="新对话" @click="startNewChat">
          <Edit3 :size="18" />
        </button>
        <!-- 关闭按钮 -->
        <button class="icon-button close-btn" @click="closePanel">
          <X :size="18" />
        </button>
      </div>
    </div>

    <!-- 统一的左上角工作区选择器 - 所有模式都显示 -->
    <div class="floating-workspace-selector" :class="{ 'sidebar-position': !isExpanded }">
      <div class="floating-dropdown" @click.stop="toggleExpandedWorkspaceMenu">
        <Folder :size="16" />
        <span class="floating-dropdown-label">{{ workspaceName }}</span>
        <ChevronDown :size="14" />

        <!-- 下拉菜单 -->
        <div v-if="showExpandedWorkspaceMenu" class="floating-dropdown-menu" @click.stop>
          <div class="floating-menu-header">工作区列表</div>
          <div class="floating-workspace-list">
            <div class="floating-list-section-title">当前打开</div>
            <div
              v-for="tab in workspaceTabs"
              :key="tab.id"
              class="floating-workspace-item"
              :class="{ active: tab.path === currentWorkspacePath }"
              @click="handleWorkspaceSelect(tab.path)"
            >
              <Folder :size="14" />
              <div class="floating-workspace-info">
                <div class="floating-workspace-name">{{ getWorkspaceName(tab.path) }}</div>
              </div>
              <Check v-if="tab.path === currentWorkspacePath" :size="16" class="floating-check-icon" />
            </div>
          </div>
          <div class="floating-menu-footer">
            <button class="floating-menu-footer-btn" @click="goToWorkspaceSettings">
              <Settings :size="14" />
              AI空间
            </button>
          </div>
        </div>
      </div>
    </div>


    <!-- 历史记录弹窗 -->
    <div v-if="showHistoryPopup" class="history-popup-overlay" @click="showHistoryPopup = false">
      <div class="history-popup" @click.stop>
        <div class="history-popup-header">
          <h3>历史记录</h3>
          <div class="history-header-actions">
            <button class="icon-button" title="搜索">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </button>
            <button class="icon-button" @click="showHistoryPopup = false">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>
        <div class="history-list">
          <div
            v-for="chat in historyList"
            :key="chat.id"
            class="history-item"
            :class="{ active: conversationId === chat.id }"
            @click="switchToConversation(chat.id)"
          >
            <div class="history-item-content">
              <div class="history-title">{{ chat.title }}</div>
              <div class="history-time">{{ formatHistoryTime(chat.timestamp) }}</div>
            </div>
          </div>
          <div v-if="historyList.length === 0" class="history-empty">
            暂无历史记录
          </div>
        </div>
      </div>
    </div>

    <!-- 展开模式：主内容区布局 -->
    <div class="expanded-main-content" v-if="isExpanded">
      <!-- AI 聊天区域 -->
      <div class="expanded-chat-area" >
        <div class="panel-content">
          <div class="chat-container" ref="chatContainer" @scroll="onChatScroll">
            <div class="chat-messages">
              <div class="conversation-header" v-if="messages.length > 0">
                <span class="date">{{ new Date().toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric', weekday: 'long' }) }}</span>
                <span class="dot">·</span>
                <span class="source">炼书 AI</span>
              </div>

              <template v-for="(message, index) in messages" :key="index">
                <!-- 用户消息 -->
                <div v-if="message.type === 'user'" class="message user">
                  <div class="message-content">
                    <p>{{ message.text }}</p>
                  </div>
                  <div class="message-time">{{ formatTime(message.timestamp) }}</div>
                </div>

                <!-- AI消息 -->
                <div v-else class="message ai-response">
                  <!-- 思考过程卡片 -->
                  <div v-if="message.thinking" class="thinking-card" :class="{ collapsed: message.thinkingCollapsed }">
                    <div class="thinking-header" @click="toggleThinking(index)">
                      <svg class="chevron" :class="{ expanded: !message.thinkingCollapsed }" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="9 18 15 12 9 6"></polyline>
                      </svg>
                      <span class="thinking-title">
                        {{ message.thinkingCollapsed ? '查看思考过程' : '思考过程' }}
                      </span>
                      <span class="thinking-badge" v-if="message.thinking.nodes && message.thinking.nodes.length > 0">
                        {{ message.thinking.nodes.length }} 步骤
                      </span>
                    </div>

                    <!-- 思考过程详情 -->
                    <div v-if="!message.thinkingCollapsed" class="thinking-body">
                      <!-- 当前思考/执行提示 -->
                      <div v-if="message.thinking.message" class="thinking-section">
                        <div class="thinking-status">
                          {{ message.thinking.message }}
                        </div>
                      </div>

                      <!-- 节点执行 -->
                      <div v-if="message.thinking.nodes && message.thinking.nodes.length > 0" class="thinking-section">
                        <div v-for="(node, nIdx) in message.thinking.nodes" :key="nIdx" class="node-item">
                          <div class="node-header">
                            <span class="node-icon">{{ getNodeIcon(node.type) }}</span>
                            <span class="node-name">{{ node.label || node.type }}</span>
                            <span class="node-status" :class="node.status">{{ getNodeStatusText(node.status) }}</span>
                          </div>
                        </div>
                      </div>


                      <!-- 进度条 -->
                      <div v-if="message.thinking.progress" class="thinking-section">
                        <div class="progress-info">
                          <span class="progress-text">
                            进度: {{ message.thinking.progress.completed }}/{{ message.thinking.progress.total }}
                            ({{ message.thinking.progress.percentage }}%)
                          </span>
                        </div>
                        <div class="progress-bar-wrapper">
                          <div class="progress-bar" :style="{ width: message.thinking.progress.percentage + '%' }"></div>
                        </div>
                      </div>

                      <!-- 工具调用结果（含推理文本） -->
                      <div v-if="message.thinking.toolResults && message.thinking.toolResults.length > 0" class="thinking-section">
                        <template v-for="(tool, toolIdx) in message.thinking.toolResults" :key="toolIdx">
                          <div v-if="tool.thinkingBefore" class="thinking-text-block" v-html="renderMarkdown(tool.thinkingBefore)"></div>
                          <ToolRenderer :tool="tool" />
                        </template>
                      </div>

                      <!-- 当前流式推理文本（波浪渐显） -->
                      <div v-if="message.thinking.streamSegments && message.thinking.streamSegments.length > 0" class="thinking-section">
                        <div class="thinking-text-block streaming"><span v-for="(seg, si) in message.thinking.streamSegments" :key="si" class="wave-token">{{ seg }}</span></div>
                      </div>
                    </div>
                  </div>

                  <!-- 待确认操作 -->
                  <div v-if="message.pendingAction" class="pending-action-card">
                    <div class="pending-icon">⚠️</div>
                    <div class="pending-content">
                      <div class="pending-title">需要您的确认</div>
                      <div class="pending-description">{{ message.pendingAction.description }}</div>
                    </div>
                    <div class="pending-actions">
                      <button class="btn-cancel" @click="handleActionCancel(message.pendingAction.token)">
                        {{ message.pendingAction.cancelText || '取消' }}
                      </button>
                      <button class="btn-confirm" @click="handleActionConfirm(message.pendingAction.token)">
                        {{ message.pendingAction.confirmText || '确认' }}
                      </button>
                    </div>
                  </div>

                  <!-- AI 最终响应 -->
                  <div v-if="message.text" class="ai-message-wrapper">
                    <div class="markdown-content" v-html="renderMarkdown(message.text)"></div>
                    <!-- 操作按钮组 -->
                    <div class="response-actions" v-if="message.text && !isLoading">
                      <button class="action-btn" @click="copyMessage(message.text)" title="复制">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                        </svg>
                      </button>
                      <button class="action-btn" title="重新生成">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M23 4v6h-6"></path>
                          <path d="M1 20v-6h6"></path>
                          <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                        </svg>
                      </button>
                    </div>
                  </div>

                  <div class="message-time">{{ formatTime(message.timestamp) }}</div>
                </div>
              </template>

              <!-- Welcome/Empty State -->
              <div v-if="messages.length === 0" class="empty-state">
                <div class="empty-icon">✨</div>
                <h3>我能帮你做什么？</h3>
                <div class="suggestion-chips">
                  <button class="chip" @click="userInput='帮我写一份周报'">📝 帮我写一份周报</button>
                  <button class="chip" @click="userInput='解释一下这段代码'">💻 解释一下这段代码</button>
                  <button class="chip" @click="userInput='润色这段文字'">🎨 润色这段文字</button>
                </div>
              </div>

              <!-- 工具执行审批面板 -->
              <ToolApprovalPanel
                v-if="pendingApproval"
                :tool-call="pendingApproval.tool_call"
                :allowed-decisions="pendingApproval.allowed_decisions"
                @approve="handleToolApproval('approve')"
                @approve-all="handleToolApprovalAll"
                @reject="handleToolApproval('reject')"
              />

              <!-- Todo 进度卡片（底部固定，实时更新） -->
              <div v-if="currentTodos.length > 0 && isLoading" class="todo-card" :class="{ collapsed: todoCollapsed }">
                <div class="todo-card-header" @click="todoCollapsed = !todoCollapsed">
                  <svg class="todo-chevron" :class="{ expanded: !todoCollapsed }" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
                  <span class="todo-card-icon">📋</span>
                  <span class="todo-card-title">执行计划</span>
                  <span class="todo-card-progress" v-if="todoProgress">
                    {{ todoProgress.completed }}/{{ todoProgress.total }}
                  </span>
                  <div class="todo-progress-bar" v-if="todoProgress">
                    <div class="todo-progress-fill" :style="{ width: todoProgress.percentage + '%' }"></div>
                  </div>
                </div>
                <div class="todo-card-body">
                  <div v-for="(todo, tIdx) in currentTodos" :key="tIdx" class="todo-card-item" :class="todo.status">
                    <span class="todo-card-checkbox">
                      <svg v-if="todo.status === 'completed'" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                      <svg v-else-if="todo.status === 'in_progress'" class="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg>
                      <span v-else class="todo-empty-circle"></span>
                    </span>
                    <span class="todo-card-text">{{ todo.content }}</span>
                  </div>
                </div>
              </div>

              <!-- 加载状态 -->
              <div v-if="isLoading" class="loading-indicator">
                <span class="loading-dot"></span>
                <span class="loading-dot"></span>
                <span class="loading-dot"></span>
              </div>
            </div>
          </div>

          <!-- 输入区域 -->
          <div class="input-wrapper expanded-input-wrapper">
            <div class="input-container">
              <div class="input-tools-left">
                <!-- 展开模式：收缩为侧边栏（右箭头） -->
                <button class="tool-btn expand-btn" @click="switchToPanel" title="收缩为侧边栏">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M5 12h14"></path>
                    <path d="m12 5 7 7-7 7"></path>
                  </svg>
                </button>
                <button class="tool-btn text-btn">书灵</button>
              </div>

              <textarea
                v-model="userInput"
                placeholder="询问、搜索或制作任何内容..."
                @keydown.enter="handleKeyDown"
                class="message-input"
                rows="1"
                ref="textareaRef"
              ></textarea>

              <div class="input-footer">
                <div class="footer-left">
                  <button class="tool-btn" title="附件">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path>
                    </svg>
                  </button>
                  <button class="tool-btn text-btn gray">自动</button>
                  <button class="tool-btn text-btn gray">🌐 全部信息源</button>
                </div>
                <button v-if="isLoading" class="stop-circle-btn" @click="stopMessage" title="停止生成">
                  <span class="stop-icon"></span>
                </button>
                <button v-else class="send-circle-btn" @click="sendMessage" :disabled="!userInput.trim()">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="12" y1="19" x2="12" y2="5"></line>
                    <polyline points="5 12 12 5 19 12"></polyline>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>


      <!-- 右侧拓展面板 -->
      <transition name="slide-panel">
        <div v-if="showExtensionPanel" class="extension-panel">
          <!-- 空间目录模块 -->
          <div class="extension-section">
            <div class="ext-section-header" @click="toggleExtSection('files')">
              <ChevronRight :size="14" :class="{ rotated: expandedExtSections.files }" />
              <Folder :size="14" />
              <span class="ext-section-title">空间目录</span>
            </div>
            <div v-show="expandedExtSections.files" class="ext-section-content">
              <FileTreePanel :workspace-path="currentWorkspacePath" />
            </div>
          </div>

          <!-- Skills 模块 -->
          <div class="extension-section">
            <div class="ext-section-header" @click="toggleExtSection('skills')">
              <ChevronRight :size="14" :class="{ rotated: expandedExtSections.skills }" />
              <Sparkles :size="14" />
              <span class="ext-section-title">技能</span>
            </div>
            <div v-show="expandedExtSections.skills" class="ext-section-content">
              <div class="ext-section-placeholder">技能模块开发中...</div>
            </div>
          </div>
        </div>
      </transition>


      <!-- 右上角：操作按钮（展开模式） -->
      <div class="expanded-floating-toolbar expanded-toolbar-right" :class="{ shifted: showExtensionPanel }">
        <!-- 新建会话 -->
        <button class="expanded-floating-btn" @click="startNewChat" title="新建会话">
          <PenSquare :size="18" />
        </button>

        <!-- 历史记录 -->
        <button class="expanded-floating-btn" @click="toggleHistoryPopup" title="历史记录">
          <Clock :size="18" />
        </button>

        <!-- 拓展区开关 -->
        <button
          class="expanded-floating-btn"
          :class="{ active: showExtensionPanel }"
          @click="showExtensionPanel = !showExtensionPanel"
          title="拓展区"
        >
          <LayoutGrid :size="18" />
        </button>
      </div>
    </div>

    <!-- 正常侧边栏模式 - AI 内容 -->
    <div class="panel-content" v-else>
      <div class="chat-container" ref="chatContainer">
        <div class="chat-messages">
          <div class="conversation-header" v-if="messages.length > 0">
             <span class="date">{{ new Date().toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric', weekday: 'long' }) }}</span>
             <span class="dot">·</span>
             <span class="source">炼书 AI</span>
          </div>

          <template v-for="(message, index) in messages" :key="index">
            <!-- 用户消息 -->
            <div v-if="message.type === 'user'" class="message user">
              <div class="message-content">
                <p>{{ message.text }}</p>
              </div>
              <div class="message-time">{{ formatTime(message.timestamp) }}</div>
            </div>

            <!-- AI消息 -->
            <div v-else class="message ai-response">
              <!-- 思考过程卡片 -->
              <div v-if="message.thinking" class="thinking-card" :class="{ collapsed: message.thinkingCollapsed }">
                <div class="thinking-header" @click="toggleThinking(index)">
                  <svg class="chevron" :class="{ expanded: !message.thinkingCollapsed }" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="9 18 15 12 9 6"></polyline>
                  </svg>
                  <span class="thinking-title">
                    {{ message.thinkingCollapsed ? '查看思考过程' : '思考过程' }}
                  </span>
                  <span class="thinking-badge" v-if="message.thinking.nodes && message.thinking.nodes.length > 0">
                    {{ message.thinking.nodes.length }} 步骤
                  </span>
                </div>

                <!-- 思考过程详情 -->
                <div v-if="!message.thinkingCollapsed" class="thinking-body">
                  <!-- 当前思考/执行提示 -->
                  <div v-if="message.thinking.message" class="thinking-section">
                    <div class="thinking-status">
                      {{ message.thinking.message }}
                    </div>
                  </div>

                  <!-- 节点执行 -->
                  <div v-if="message.thinking.nodes && message.thinking.nodes.length > 0" class="thinking-section">
                    <div v-for="(node, nIdx) in message.thinking.nodes" :key="nIdx" class="node-item">
                      <div class="node-header">
                        <span class="node-icon">{{ getNodeIcon(node.type) }}</span>
                        <span class="node-name">{{ node.label || node.type }}</span>
                        <span class="node-status" :class="node.status">{{ getNodeStatusText(node.status) }}</span>
                      </div>
                    </div>
                  </div>

                  <!-- 进度条 -->
                  <div v-if="message.thinking.progress" class="thinking-section">
                    <div class="progress-info">
                      <span class="progress-text">
                        进度: {{ message.thinking.progress.completed }}/{{ message.thinking.progress.total }}
                        ({{ message.thinking.progress.percentage }}%)
                      </span>
                    </div>
                    <div class="progress-bar-wrapper">
                      <div class="progress-bar" :style="{ width: message.thinking.progress.percentage + '%' }"></div>
                    </div>
                  </div>

                  <!-- 工具调用结果（含推理文本） -->
                  <div v-if="message.thinking.toolResults && message.thinking.toolResults.length > 0" class="thinking-section">
                    <template v-for="(tool, toolIdx) in message.thinking.toolResults" :key="toolIdx">
                      <div v-if="tool.thinkingBefore" class="thinking-text-block" v-html="renderMarkdown(tool.thinkingBefore)"></div>
                      <ToolRenderer :tool="tool" />
                    </template>
                  </div>

                  <!-- 当前流式推理文本（波浪渐显） -->
                  <div v-if="message.thinking.streamSegments && message.thinking.streamSegments.length > 0" class="thinking-section">
                    <div class="thinking-text-block streaming"><span v-for="(seg, si) in message.thinking.streamSegments" :key="si" class="wave-token">{{ seg }}</span></div>
                  </div>
                </div>
              </div>

              <!-- 待确认操作 -->
              <div v-if="message.pendingAction" class="pending-action-card">
                <div class="pending-icon">⚠️</div>
                <div class="pending-content">
                  <div class="pending-title">需要您的确认</div>
                  <div class="pending-description">{{ message.pendingAction.description }}</div>
                </div>
                <div class="pending-actions">
                  <button class="btn-cancel" @click="handleActionCancel(message.pendingAction.token)">
                    {{ message.pendingAction.cancelText || '取消' }}
                  </button>
                  <button class="btn-confirm" @click="handleActionConfirm(message.pendingAction.token)">
                    {{ message.pendingAction.confirmText || '确认' }}
                  </button>
                </div>
              </div>

              <!-- AI 最终响应 -->
              <div v-if="message.text" class="ai-message-wrapper">
                <div class="markdown-content" v-html="renderMarkdown(message.text)"></div>
                <!-- 操作按钮组 -->
                <div class="response-actions" v-if="message.text && !isLoading">
                  <button class="action-btn" @click="copyMessage(message.text)" title="复制">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>
                  </button>
                  <button class="action-btn" title="重新生成">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M23 4v6h-6"></path>
                      <path d="M1 20v-6h6"></path>
                      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                    </svg>
                  </button>
                </div>
              </div>

              <div class="message-time">{{ formatTime(message.timestamp) }}</div>
            </div>
          </template>

          <!-- Welcome/Empty State -->
          <div v-if="messages.length === 0" class="empty-state">
            <div class="empty-icon">✨</div>
            <h3>我能帮你做什么？</h3>
            <div class="suggestion-chips">
              <button class="chip" @click="userInput='帮我写一份周报'">📝 帮我写一份周报</button>
              <button class="chip" @click="userInput='解释一下这段代码'">💻 解释一下这段代码</button>
              <button class="chip" @click="userInput='润色这段文字'">🎨 润色这段文字</button>
            </div>
          </div>

          <!-- Todo 进度卡片（底部固定，实时更新） -->
          <div v-if="currentTodos.length > 0 && isLoading" class="todo-card" :class="{ collapsed: todoCollapsed }">
            <div class="todo-card-header" @click="todoCollapsed = !todoCollapsed">
              <svg class="todo-chevron" :class="{ expanded: !todoCollapsed }" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
              <span class="todo-card-icon">📋</span>
              <span class="todo-card-title">执行计划</span>
              <span class="todo-card-progress" v-if="todoProgress">
                {{ todoProgress.completed }}/{{ todoProgress.total }}
              </span>
              <div class="todo-progress-bar" v-if="todoProgress">
                <div class="todo-progress-fill" :style="{ width: todoProgress.percentage + '%' }"></div>
              </div>
            </div>
            <div class="todo-card-body">
              <div v-for="(todo, tIdx) in currentTodos" :key="tIdx" class="todo-card-item" :class="todo.status">
                <span class="todo-card-checkbox">
                  <svg v-if="todo.status === 'completed'" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  <svg v-else-if="todo.status === 'in_progress'" class="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg>
                  <span v-else class="todo-empty-circle"></span>
                </span>
                <span class="todo-card-text">{{ todo.content }}</span>
              </div>
            </div>
          </div>

          <!-- 加载状态 -->
          <div v-if="isLoading" class="loading-indicator">
            <span class="loading-dot"></span>
            <span class="loading-dot"></span>
            <span class="loading-dot"></span>
          </div>
        </div>
      </div>

      <!-- 输入区域 -->
      <div class="input-wrapper">
        <div class="input-container">
           <div class="input-tools-left">
             <!-- 收缩模式：展开为全屏（左箭头） -->
             <button v-if="!isExpanded" class="tool-btn expand-btn" @click="switchToMainPage" title="展开为全屏">
               <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                 <path d="M5 12h14"></path>
                 <path d="m12 5-7 7 7 7"></path>
               </svg>
             </button>
             <!-- 展开模式：收缩为侧边栏（右箭头） -->
             <button v-else class="tool-btn expand-btn" @click="switchToPanel" title="收缩为侧边栏">
               <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                 <path d="M5 12h14"></path>
                 <path d="m12 5 7 7-7 7"></path>
               </svg>
             </button>
              <button class="tool-btn text-btn">书灵
              </button>
           </div>

          <textarea
              v-model="userInput"
              placeholder="询问、搜索或制作任何内容..."
              @keydown.enter="handleKeyDown"
              class="message-input"
              rows="1"
              ref="textareaRef"
          ></textarea>

          <div class="input-footer">
            <div class="footer-left">
              <button class="tool-btn" title="附件">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                   <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path>
                </svg>
              </button>
               <button class="tool-btn text-btn gray">自动</button>
               <button class="tool-btn text-btn gray">🌐 全部信息源</button>
            </div>
            <button v-if="isLoading" class="stop-circle-btn" @click="stopMessage" title="停止生成">
              <span class="stop-icon"></span>
            </button>
            <button v-else class="send-circle-btn" @click="sendMessage" :disabled="!userInput.trim()">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="19" x2="12" y2="5"></line>
                <polyline points="5 12 12 5 19 12"></polyline>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, defineProps, defineEmits, onMounted, onUnmounted, nextTick, watch, computed, inject } from 'vue';
import { useRouter } from 'vue-router';
import { triggerUIAction } from '@/views/ai/controller.ts';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';
import 'highlight.js/styles/github-dark.css';
import markdownItKatex from '@vscode/markdown-it-katex';
import 'katex/dist/katex.min.css';
import { Sparkles, Clock, Folder, Check, ChevronDown, ChevronRight, PenSquare, LayoutGrid, Settings, X, Edit3 } from 'lucide-vue-next';
import { ensureAgentServerRunning } from '@/api/agent/agentApi';
import { loadAIConfigAsync, type AIProvider } from '@/views/ai/config/ai-model-config';
import ToolRenderer from './tools/ToolRenderer.vue';
import ToolApprovalPanel from './tools/ToolApprovalPanel.vue';
import FileTreePanel from './FileTreePanel.vue';
import { getWorkspaceName } from '@/core/workspace/workspace-service';
import { useWorkspaceTabs, switchToTab } from '@/core/workspace/workspace-tabs-service';
import {
  createConversation,
  addMessage,
  updateConversationTitle,
  getMessages,
  getConversations,
  type ThinkingData
} from '@/core/data/db/ai-conversation-repository';

const router = useRouter();

// 初始化 markdown-it with LaTeX support
const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  highlight: function (str, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return '<pre class="hljs"><code>' +
               hljs.highlight(str, { language: lang, ignoreIllegals: true }).value +
               '</code></pre>';
      } catch (__) {}
    }
    return '<pre class="hljs"><code>' + md.utils.escapeHtml(str) + '</code></pre>';
  }
}).use(markdownItKatex);

const props = defineProps<{
  isOpen: boolean,
  displayMode: 'sidebar' | 'modal' | 'main',
  workspace?: string | null,
  conversationIdProp?: string,  // 新增：从外部传入的会话 ID
}>();

const emit = defineEmits<{
  'update:isOpen': [value: boolean],
  'update:displayMode': [value: 'sidebar' | 'modal'],
  'conversationCreated': [conversationId: string],  // 新增：会话创建事件
}>();

// 内部模式状态：AI 或终端

// 注入主题状态（isDarkTheme 是一个 ref）
const isDarkTheme = inject<{ value: boolean }>('isDarkTheme');
const isDark = computed(() => isDarkTheme?.value ?? false);

// 消息接口
interface Message {
  type: 'user' | 'ai'
  text: string
  timestamp: number
  thinking?: {
    message?: string  // 当前思考/工具执行提示
    nodes?: Array<{ type: string; label?: string; status?: string }>
    todoList?: Array<{ content: string; activeForm?: string; status: string }>
    progress?: { completed: number; total: number; percentage: number }
    toolResults?: Array<{ name: string; result: string }>
  }
  thinkingCollapsed?: boolean
  pendingAction?: {
    token: string
    tool: string
    description: string
    confirmText?: string
    cancelText?: string
  }
}

const userInput = ref('');
const messages = ref<Message[]>([]);
const chatContainer = ref<HTMLElement | null>(null);
const conversationId = ref('');
const isLoading = ref(false);
const textareaRef = ref<HTMLTextAreaElement | null>(null);
let currentFetchController: AbortController | null = null;
const currentTodos = ref<Array<{ content: string; status: string }>>([]);
const todoCollapsed = ref(false);
let currentRoundHasTodos = false; // 当前轮是否有 write_todos 调用
let pendingThinkingText = ''; // 工具调用前的推理文本缓冲

// 工具执行审批状态
const pendingApproval = ref<{
  id: string;
  tool_call: {
    id: string;
    name: string;
    args: Record<string, unknown>;
  };
  allowed_decisions: string[];
} | null>(null);

// 自动批准的工具白名单（当前会话）
const autoApprovedTools = ref<Set<string>>(new Set());

// Todo 进度计算
const todoProgress = computed(() => {
  const todos = currentTodos.value;
  if (todos.length === 0) return null;
  const completed = todos.filter(t => t.status === 'completed').length;
  return { completed, total: todos.length, percentage: Math.round((completed / todos.length) * 100) };
});

// 展开模式状态（true = 全屏模式，false = 侧边栏模式）
const isExpanded = ref(false);

// 历史记录弹窗
const showHistoryPopup = ref(false);
const historyList = ref<Array<{ id: string; title: string; timestamp: number }>>([]);

// 展开模式 - 拓展面板显示状态
const showExtensionPanel = ref(false);

// 展开模式 - 拓展区模块展开状态
const expandedExtSections = ref<Record<string, boolean>>({
  files: true,
  skills: false
});

// 展开模式 - 工作区菜单显示状态
const showExpandedWorkspaceMenu = ref(false);

// 切换展开模式工作区菜单
const toggleExpandedWorkspaceMenu = (event: Event) => {
  event.stopPropagation();
  showExpandedWorkspaceMenu.value = !showExpandedWorkspaceMenu.value;
};

// 点击外部关闭工作区菜单
const handleClickOutside = (event: MouseEvent) => {
  const target = event.target as HTMLElement;
  // 如果点击的不是工作区选择器内部，关闭菜单
  if (!target.closest('.floating-workspace-selector') && showExpandedWorkspaceMenu.value) {
    showExpandedWorkspaceMenu.value = false;
  }
};

// 跳转到AI空间
const goToWorkspaceSettings = () => {
  showExpandedWorkspaceMenu.value = false;
  // 收起为侧边栏模式，使侧边栏挤压内容而不是覆盖
  isExpanded.value = false;
  router.push('/workspace-home');
};

// 切换拓展区模块展开状态
const toggleExtSection = (section: string) => {
  expandedExtSections.value[section] = !expandedExtSections.value[section];
};

// 工作区管理 - 使用共享工作区服务
import { useSharedWorkspace } from '@/core/workspace/shared-workspace-service';
const { currentWorkspacePath: sharedWorkspacePath, switchWorkspace } = useSharedWorkspace();
const { openTabs: workspaceTabs, loadTabs, switchTab } = useWorkspaceTabs();
const showWorkspaceMenu = ref(false);

// 使用共享工作区路径
const currentWorkspacePath = computed(() => sharedWorkspacePath.value);

const workspaceName = computed(() => {
  if (currentWorkspacePath.value) {
    return getWorkspaceName(currentWorkspacePath.value);
  }
  return '未选择工作区';
});

// 切换工作区菜单
const toggleWorkspaceMenu = () => {
  showWorkspaceMenu.value = !showWorkspaceMenu.value;
};

// 处理工作区选择
const handleWorkspaceSelect = async (path: string) => {
  console.log('🔹 handleWorkspaceSelect called with:', path);
  console.log('🔹 currentWorkspacePath:', currentWorkspacePath.value);

  // 如果选中的是当前工作区，仅关闭弹窗
  if (path === currentWorkspacePath.value) {
    showWorkspaceMenu.value = false;
    return;
  }

  // 使用共享工作区服务切换（AI 和终端会同步）
  switchWorkspace(path);

  // 切换到对应的 Tab
  const tab = workspaceTabs.value.find(t => t.path === path);
  if (tab) {
    switchTab(tab.id);
  }

  // 立即关闭弹窗
  showWorkspaceMenu.value = false;

  // 切换工作区后，需要重新加载与此工作区关联的历史记录
  await loadHistoryList();

  // 开始新对话（清空当前对话）
  startNewChat();

  console.log('✅ 切换工作区完成:', path);
};

// 获取与当前工作区关联的工作区路径（用于加载历史记录）
const effectiveWorkspace = computed(() => currentWorkspacePath.value || props.workspace);

// 渲染Markdown
const renderMarkdown = (text: string) => {
  if (!text) return '';
  let html = md.render(text);

  // 为代码块添加复制按钮
  html = html.replace(
    /<pre class="hljs"><code>([\s\S]*?)<\/code><\/pre>/g,
    (match, code) => {
      const decodedCode = code
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"');

      return `
        <div class="code-block-wrapper">
          <button class="code-copy-btn" onclick="navigator.clipboard.writeText(\`${decodedCode.replace(/`/g, '\\`')}\`); this.innerHTML='✓ 已复制'; setTimeout(() => this.innerHTML='复制', 2000)">复制</button>
          <pre class="hljs"><code>${code}</code></pre>
        </div>
      `;
    }
  );

  return html;
};

// 格式化时间
const formatTime = (timestamp: number) => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
};

// 切换显示模式
const toggleDisplayMode = () => {
  const newMode = props.displayMode === 'modal' ? 'sidebar' : 'modal';
  emit('update:displayMode', newMode);
};

// 复制消息内容
const copyMessage = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    // TODO: 可以添加一个Toast提示
  } catch (err) {
    console.error('复制失败:', err);
  }
};

// 关闭面板
const closePanel = () => {
  emit('update:isOpen', false);
};


const startNewChat = () => {
  // 使用临时 ID，不创建数据库记录
  conversationId.value = generateSessionId();
  messages.value = [];
  userInput.value = '';
  currentTodos.value = [];
  currentRoundHasTodos = false;
  todoCollapsed.value = false;
  // 清空自动批准白名单
  autoApprovedTools.value.clear();
  pendingApproval.value = null;
};

// 切换到展开模式（全屏）
const switchToMainPage = () => {
  isExpanded.value = true;
};

// 切换到收缩模式（侧边栏）
const switchToPanel = () => {
  isExpanded.value = false;
};


// 切换历史记录弹窗
const toggleHistoryPopup = async () => {
  showHistoryPopup.value = !showHistoryPopup.value;

  // 如果打开弹窗，加载历史记录
  if (showHistoryPopup.value) {
    await loadHistoryList();
  }
};

// 加载历史记录列表
const loadHistoryList = async () => {
  try {
    const conversations = await getConversations(effectiveWorkspace.value || undefined, 20);
    historyList.value = conversations.map(c => ({
      id: c.id,
      title: c.title,
      timestamp: new Date(c.lastMessageAt || c.createTime).getTime()
    }));
    console.log('✅ 加载历史记录:', historyList.value.length);
  } catch (error) {
    console.error('❌ 加载历史记录失败:', error);
  }
};

// 切换到指定会话
const switchToConversation = async (chatId: string) => {
  conversationId.value = chatId;
  await loadConversationHistory(chatId);
  showHistoryPopup.value = false;
  console.log('✅ 切换到会话:', chatId);
};

// 格式化历史记录时间
const formatHistoryTime = (timestamp: number) => {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`;
  if (diff < 604800000) return `${Math.floor(diff / 86400000)} 天前`;
  return date.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
};

// 切换思考过程的展开/折叠
const toggleThinking = (index: number) => {
  if (messages.value[index]) {
    messages.value[index].thinkingCollapsed = !messages.value[index].thinkingCollapsed;
  }
};

// 获取节点图标
const getNodeIcon = (nodeType: string) => {
  const icons: Record<string, string> = {
    understanding: '🤔',
    planning: '📋',
    execution: '⚙️',
    observation: '👁️',
    response: '💬'
  };
  return icons[nodeType] || '▪️';
};

// 获取节点状态文本
const getNodeStatusText = (status: string) => {
  const texts: Record<string, string> = {
    running: '执行中',
    completed: '已完成',
    failed: '失败'
  };
  return texts[status] || '';
};

// 处理待确认操作
const handleActionConfirm = async (token: string) => {
  console.log('确认操作:', token);

  // 找到对应的消息，移除 pendingAction
  const msgIndex = messages.value.findIndex(m => m.pendingAction?.token === token);
  if (msgIndex >= 0) {
    messages.value[msgIndex].pendingAction = undefined;
    // 重置当前消息索引为这条消息，以便继续接收后续事件
    currentAIMessageIndex = msgIndex;
  }

  isLoading.value = true;

  try {
    // 发送确认请求
    await sendChatToBackend(
      '',
      conversationId.value,
      handleSSEEvent,
      () => {
        isLoading.value = false;
        currentAIMessageIndex = -1;
        scrollToBottom();
      },
      (error) => {
        console.error('确认操作失败:', error);
        isLoading.value = false;
        currentAIMessageIndex = -1;
      },
      token,        // actionToken
      true          // actionConfirmed
    );
  } catch (error) {
    console.error('确认操作失败:', error);
    isLoading.value = false;
    currentAIMessageIndex = -1;
  }
};

const handleActionCancel = (token: string) => {
  console.log('取消操作:', token);

  // 找到对应的消息，移除 pendingAction，并显示取消提示
  const msgIndex = messages.value.findIndex(m => m.pendingAction?.token === token);
  if (msgIndex >= 0) {
    messages.value[msgIndex].pendingAction = undefined;
    messages.value[msgIndex].text = '操作已取消';
  }
};

// 自动调整输入框高度
watch(userInput, () => {
  nextTick(() => {
    if (textareaRef.value) {
      textareaRef.value.style.height = 'auto';
      textareaRef.value.style.height = textareaRef.value.scrollHeight + 'px';
    }
  });
});

// 处理回车键 - Ctrl+Enter 或 Shift+Enter 换行，Enter 发送
const handleKeyDown = (event: KeyboardEvent) => {
  // 如果按下了 Ctrl 或 Shift 键，允许换行
  if (event.ctrlKey || event.shiftKey) {
    return; // 允许默认的换行行为
  }

  // 否则阻止默认行为并发送消息
  event.preventDefault();
  sendMessage();
};

// 当前正在处理的 AI 消息索引
let currentAIMessageIndex = -1;

// 处理 SSE 事件
const handleSSEEvent = async (event: SSEEvent) => {
  console.log('SSE Event:', event);

  // 确保有当前的 AI 消息
  if (currentAIMessageIndex === -1 || !messages.value[currentAIMessageIndex]) {
    return;
  }

  const aiMessage = messages.value[currentAIMessageIndex];

  // 处理各种事件
  switch (event.event) {
    case 'start':
      // 对话开始
      conversationId.value = event.conversationId || conversationId.value;
      break;

    case 'node_enter':
      // 节点进入
      if (!aiMessage.thinking) {
        aiMessage.thinking = { nodes: [] };
      }
      if (!aiMessage.thinking.nodes) {
        aiMessage.thinking.nodes = [];
      }
      aiMessage.thinking.nodes.push({
        type: event.nodeType,
        label: getNodeLabel(event.nodeType),
        status: 'running'
      });
      scrollToBottom();
      break;

    case 'node_exit':
      // 节点退出
      if (aiMessage.thinking?.nodes) {
        const lastNode = aiMessage.thinking.nodes[aiMessage.thinking.nodes.length - 1];
        if (lastNode) {
          lastNode.status = event.status || 'completed';
        }
      }
      scrollToBottom();
      break;

    case 'thinking':
      // 思考/工具执行提示（显示在思考卡片中）
      if (!aiMessage.thinking) {
        aiMessage.thinking = {};
      }
      aiMessage.thinking.message = event.message;
      scrollToBottom();
      break;

    case 'tool_call':
      // 工具调用开始
      if (!aiMessage.thinking) {
        aiMessage.thinking = {};
      }
      if (!aiMessage.thinking.toolResults) {
        aiMessage.thinking.toolResults = [];
      }
      // 把工具调用前的推理文本附到这个工具上
      const thinkingBefore = pendingThinkingText.trim();
      pendingThinkingText = '';
      // 清除思考区的流式文本（已归入工具的 thinkingBefore）
      aiMessage.thinking.streamingText = '';
      aiMessage.thinking.streamSegments = [];
      // 添加新的工具调用
      aiMessage.thinking.toolResults.push({
        id: event.toolId,
        name: event.name,
        args: event.args,
        isLoading: true,
        isError: false,
        thinkingBefore: thinkingBefore || undefined
      });
      // 标记当前轮有 write_todos 调用
      if (event.name === 'write_todos') {
        currentRoundHasTodos = true;
      }
      scrollToBottom();
      break;

    case 'tool_result':
      // 工具结果返回 — 优先按 toolId 精确匹配，避免同名工具错配
      if (aiMessage.thinking?.toolResults) {
        let tool = aiMessage.thinking.toolResults.find((t: any) => t.id === event.toolId);
        if (!tool) {
          // fallback: 按 name 匹配还在 loading 的那个
          tool = aiMessage.thinking.toolResults.find((t: any) => t.name === event.name && t.isLoading);
        }
        if (tool) {
          tool.result = event.result;
          tool.isLoading = false;
          tool.isError = event.isError || false;
        }
      }
      scrollToBottom();
      break;

    case 'tool_call_update':
      // 工具调用参数更新（values 快照补发完整 args）
      if (aiMessage.thinking?.toolResults) {
        const tool = aiMessage.thinking.toolResults.find((t: any) => t.id === event.toolId);
        if (tool && event.args) {
          tool.args = event.args;
        }
      }
      break;

    case 'todos':
    case 'todo_list':
    case 'todo_update':
      // TODO 列表 — 仅当前轮有 write_todos 调用时才更新底部卡片
      if (currentRoundHasTodos) {
        currentTodos.value = event.todos || [];
      }
      scrollToBottom();
      break;

    case 'todo_progress':
      // 进度更新
      if (!aiMessage.thinking) {
        aiMessage.thinking = {};
      }
      aiMessage.thinking.progress = event.progress;
      scrollToBottom();
      break;

    case 'pending_action':
      // 待确认操作
      aiMessage.pendingAction = {
        token: event.pendingAction?.token || '',
        tool: event.pendingAction?.tool || '',
        description: event.pendingAction?.description || '需要确认操作',
        confirmText: event.pendingAction?.confirmText,
        cancelText: event.pendingAction?.cancelText
      };
      isLoading.value = false; // 停止加载，等待用户确认
      scrollToBottom();
      break;

    case 'response_chunk':
      // 流式文本进思考区实时显示，不触碰主消息区
      pendingThinkingText += event.content || '';
      if (!aiMessage.thinking) {
        aiMessage.thinking = {};
      }
      aiMessage.thinking.streamingText = pendingThinkingText;
      // 推入流式片段（用于波浪渐显）
      if (event.content) {
        if (!aiMessage.thinking.streamSegments) {
          aiMessage.thinking.streamSegments = [];
        }
        aiMessage.thinking.streamSegments.push(event.content);
      }
      scrollToBottom();
      break;

    case 'interrupt':
      // 工具执行需要审批
      console.log('[AiPanel] 收到中断请求:', event);

      // 检查是否在自动批准白名单中
      if (autoApprovedTools.value.has(event.tool_call.name)) {
        console.log(`[AiPanel] 工具 ${event.tool_call.name} 在白名单中，自动批准`);
        // 自动批准，不显示审批面板
        handleToolApproval('approve');
        break;
      }

      pendingApproval.value = {
        id: event.id,
        tool_call: event.tool_call,
        allowed_decisions: event.allowed_decisions || ['approve', 'reject']
      };
      isLoading.value = false; // 停止加载，等待用户审批
      scrollToBottom();
      break;

    case 'response':
      // 完整响应（非流式）
      aiMessage.text = event.content || '';
      // 当收到最终响应时，自动折叠思考过程
      if (aiMessage.thinking && aiMessage.thinkingCollapsed === undefined) {
        aiMessage.thinkingCollapsed = true;
      }
      scrollToBottom();
      break;

    case 'end':
      // 对话结束
      isLoading.value = false;
      // 最后一段缓冲文本就是最终回复（没有 tool_call 跟在后面）
      if (pendingThinkingText.trim()) {
        aiMessage.text = pendingThinkingText.trim();
      }
      pendingThinkingText = '';
      // 清除思考区流式文本
      if (aiMessage.thinking) {
        aiMessage.thinking.streamingText = '';
        aiMessage.thinking.streamSegments = [];
      }
      // 有工具调用时，自动折叠思考过程；没有工具调用则清除思考对象（纯文本回复不显示思考卡片）
      if (aiMessage.thinking?.toolResults?.length) {
        aiMessage.thinkingCollapsed = true;
      } else if (aiMessage.thinking && !aiMessage.thinking.toolResults?.length) {
        aiMessage.thinking = null as any;
      }
      todoCollapsed.value = true; // 完成后收起 todo
      // 兜底：将未完成的 todo 标记为 completed
      if (currentTodos.value.length > 0) {
        currentTodos.value = currentTodos.value.map(t =>
          t.status === 'in_progress' || t.status === 'pending'
            ? { ...t, status: 'completed' }
            : t
        );
      }
      scrollToBottom();

      // 保存 AI 消息
      if (aiMessage && aiMessage.text) {
        try {
          await addMessage(
            conversationId.value,
            'assistant',
            aiMessage.text,
            {
              thinkingData: aiMessage.thinking as ThinkingData,
              durationMs: Date.now() - aiMessage.timestamp
            }
          );
          console.log('✅ AI 消息已保存');
        } catch (error) {
          console.error('❌ 保存 AI 消息失败:', error);
        }
      }
      break;

    case 'error':
      // 错误
      aiMessage.text = `错误: ${event.message || '发生未知错误'}`;
      isLoading.value = false;
      scrollToBottom();
      break;

    case 'ui_action':
      // UI 操作命令（AI 想要点击某个按钮或操作某个 UI 元素）
      console.log('🤖 AI 正在执行 UI 操作:', event);

      if (event.uiAction) {
        const { aiId, action = 'click', params } = event.uiAction;

        // 执行 UI 操作
        const success = triggerUIAction(aiId, action, params);

        // 在思考过程中显示操作结果
        if (!aiMessage.thinking) {
          aiMessage.thinking = {};
        }
        if (!aiMessage.thinking.toolResults) {
          aiMessage.thinking.toolResults = [];
        }
        aiMessage.thinking.toolResults.push({
          name: `UI 操作: ${action}`,
          result: success ? `✅ 成功操作了元素 "${aiId}"` : `❌ 未找到元素 "${aiId}"`
        });

        scrollToBottom();
      }
      break;
  }
};

// 获取节点标签
const getNodeLabel = (nodeType: string): string => {
  const labels: Record<string, string> = {
    understanding: '理解意图',
    planning: '制定计划',
    execution: '执行操作',
    observation: '观察结果',
    response: '生成响应'
  };
  return labels[nodeType] || nodeType;
};

// UI 上下文构建已移除
// 后端已经自己加载注册信息，前端不需要再传递

// 生成会话ID
const generateSessionId = (): string => {
  return `session_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
};

// SSE 事件接口
interface SSEEvent {
  event: string;
  [key: string]: any;
}

// 获取当前启用的模型配置（复用 ai-model-config 的逻辑）
const getActiveModelConfig = async (): Promise<{ provider: string; apiKey: string; baseURL: string; model: string } | null> => {
  try {
    const store = await loadAIConfigAsync();

    // 1. 查找全局配置的 chat 模型
    const targetModelName = store.globalConfig?.chat;

    if (!targetModelName) {
      console.warn('未配置全局 chat 模型');
      return null;
    }

    // 2. 找到是由哪个 Provider 提供的
    for (const providerKey in store.configs) {
      const config = store.configs[providerKey as AIProvider];
      if (!config.enabled || !config.apiKey) continue;

      const models = config.models.chat;
      // 检查该能力下的模型列表
      if (models && models.some(m => m.name === targetModelName)) {
        return {
          provider: providerKey,  // 新增：返回 provider 信息
          apiKey: config.apiKey,
          baseURL: config.baseURL || '',
          model: targetModelName
        };
      }
    }

    console.warn(`找不到模型 ${targetModelName} 的配置信息`);
    return null;
  } catch (e) {
    console.error('获取模型配置失败:', e);
    return null;
  }
};

// 发送消息到 deepagents 后端
const sendToDeepAgent = async (
  message: string,
  threadId: string,
  onEvent: (event: SSEEvent) => void,
  onComplete: () => void,
  onError: (error: any) => void,
  workspace?: string | null
) => {
  try {
    // 确保 Agent Server 运行
    const port = await ensureAgentServerRunning();

    // 获取用户配置的模型
    const modelConfig = await getActiveModelConfig();

    console.log('[AiPanel] 模型配置:', modelConfig);

    if (!modelConfig) {
      onError(new Error('未配置 AI 模型，请在设置中配置'));
      return;
    }

    if (!modelConfig.apiKey) {
      onError(new Error('未配置 API Key，请在设置中配置'));
      return;
    }

    // 创建 AbortController 用于前端 fetch 终止
    currentFetchController = new AbortController();

    const response = await fetch(`http://127.0.0.1:${port}/api/agent/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: currentFetchController.signal,
      body: JSON.stringify({
        message,
        threadId,
        workspace,
        modelConfig: {
          provider: modelConfig.provider,
          apiKey: modelConfig.apiKey,
          baseURL: modelConfig.baseURL,
          model: modelConfig.model,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) {
      throw new Error('无法获取响应流');
    }

    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      const chunk = decoder.decode(value, { stream: true });
      buffer += chunk;

      // 按行分割数据（SSE 格式）
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmedLine = line.trim();

        if (!trimmedLine) continue;

        // SSE 格式: data: {...}
        if (trimmedLine.startsWith('data: ')) {
          const jsonStr = trimmedLine.substring(6);
          try {
            const parsed = JSON.parse(jsonStr);
            onEvent(parsed);
          } catch (e) {
            console.error('解析 SSE 事件失败:', e);
          }
        }
      }
    }

    onComplete();
  } catch (error: any) {
    if (error.name === 'AbortError') {
      console.log('[AiPanel] 请求已被用户终止');
      onComplete();
    } else {
      console.error('SSE 请求失败:', error);
      onError(error);
    }
  } finally {
    currentFetchController = null;
  }
};

// 终止 AI 回复
const stopMessage = async () => {
  try {
    const port = await ensureAgentServerRunning();
    fetch(`http://127.0.0.1:${port}/api/agent/stop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ threadId: conversationId.value }),
    }).catch(() => {});
  } catch (e) {
    // ignore
  }

  if (currentFetchController) {
    currentFetchController.abort();
    currentFetchController = null;
  }

  isLoading.value = false;
  currentAIMessageIndex = -1;
  scrollToBottom(true);
};

// 发送消息
const sendMessage = async () => {
  if (userInput.value.trim() === '' || isLoading.value) return;

  const messageText = userInput.value;

  console.log('📤 发送消息:', messageText);
  console.log('📝 当前会话 ID:', conversationId.value);

  // 用户主动发送，重置滚动状态
  userScrolledUp = false;

  // 添加用户消息到 UI
  messages.value.push({
    type: 'user',
    text: messageText,
    timestamp: Date.now()
  });

  // 清空输入
  userInput.value = '';
  // 重置高度
  if (textareaRef.value) textareaRef.value.style.height = 'auto';

  // 滚动到底部
  scrollToBottom(true);

  // 检查是否是临时 ID（以 session_ 开头）
  const isTemporaryId = conversationId.value.startsWith('session_');

  // 如果是临时 ID，先创建会话
  if (isTemporaryId) {
    try {
      console.log('🆕 首次发送消息，创建会话...');

      // 工作区必须存在（使用 effectiveWorkspace 而不是 props.workspace）
      const workspace = effectiveWorkspace.value;
      if (!workspace) {
        throw new Error('工作区未设置，无法创建会话');
      }

      const title = messageText.substring(0, 20) + (messageText.length > 20 ? '...' : '');
      const conversation = await createConversation(title, workspace);
      conversationId.value = conversation.id;
      console.log('✅ 会话已创建:', conversation.id);

      // 通知父组件会话已创建
      emit('conversationCreated', conversation.id);
    } catch (error) {
      console.error('❌ 创建会话失败:', error);
      console.error('错误详情:', error);
      // 创建失败则不继续
      return;
    }
  }

  // 保存用户消息到数据库
  try {
    console.log('💾 保存用户消息到数据库...');
    await addMessage(conversationId.value, 'user', messageText);
    console.log('✅ 用户消息已保存');

    // 如果不是首次发送（已经有标题），但是是第一条用户消息，更新标题
    if (!isTemporaryId) {
      const userMessageCount = messages.value.filter(m => m.type === 'user').length;
      console.log('📊 当前用户消息数量:', userMessageCount);

      if (userMessageCount === 1) {
        const title = messageText.substring(0, 20) + (messageText.length > 20 ? '...' : '');
        console.log('🏷️ 更新会话标题:', title);
        await updateConversationTitle(conversationId.value, title);
        console.log('✅ 会话标题已更新');
      }
    }
  } catch (error) {
    console.error('❌ 保存用户消息失败:', error);
    console.error('错误详情:', error);
  }

  // 设置加载状态
  isLoading.value = true;
  currentTodos.value = [];
  currentRoundHasTodos = false; // 重置标记
  pendingThinkingText = ''; // 重置推理缓冲
  todoCollapsed.value = false;

  // 添加一个空的AI消息
  currentAIMessageIndex = messages.value.length;
  messages.value.push({
    type: 'ai',
    text: '',
    timestamp: Date.now(),
    thinking: {},
    thinkingCollapsed: false
  });

  try {
    // 调用 deepagents 后端
    await sendToDeepAgent(
      messageText,
      conversationId.value,
      handleSSEEvent,
      () => {
        isLoading.value = false;
        currentAIMessageIndex = -1;
        scrollToBottom();
      },
      (error: any) => {
        console.error('消息发送失败:', error);
        isLoading.value = false;
        if (messages.value[currentAIMessageIndex]) {
          messages.value[currentAIMessageIndex].text = `错误: ${error.message || '消息发送失败'}`;
        }
        currentAIMessageIndex = -1;
        scrollToBottom();
      },
      effectiveWorkspace.value // 传递 workspace 参数（使用 effectiveWorkspace）
    );
  } catch (e) {
    console.error(e);
    isLoading.value = false;
    currentAIMessageIndex = -1;
  }
};

// 处理工具执行审批
const handleToolApproval = async (decision: 'approve' | 'reject') => {
  if (!pendingApproval.value) return;

  console.log(`[AiPanel] 审批决策: ${decision}`);

  try {
    // 确保 Agent Server 运行
    const port = await ensureAgentServerRunning();

    // 获取模型配置
    const modelConfig = await getActiveModelConfig();

    if (!modelConfig || !modelConfig.apiKey) {
      console.error('[AiPanel] 模型配置缺失');
      return;
    }

    // 清除审批状态
    pendingApproval.value = null;

    if (decision === 'reject') {
      // 拒绝：直接结束
      isLoading.value = false;
      if (currentAIMessageIndex >= 0 && messages.value[currentAIMessageIndex]) {
        messages.value[currentAIMessageIndex].text = '工具执行已被拒绝';
      }
      currentAIMessageIndex = -1;
      return;
    }

    // 批准：继续执行
    isLoading.value = true;

    // 确保有当前的 AI 消息
    if (currentAIMessageIndex === -1 || !messages.value[currentAIMessageIndex]) {
      currentAIMessageIndex = messages.value.length;
      messages.value.push({
        type: 'ai',
        text: '',
        timestamp: Date.now(),
        thinking: {},
        thinkingCollapsed: false
      });
    }

    // 创建新的 AbortController
    currentFetchController = new AbortController();

    const response = await fetch(`http://127.0.0.1:${port}/api/agent/approve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: currentFetchController.signal,
      body: JSON.stringify({
        threadId: conversationId.value,
        decision,
        workspace: effectiveWorkspace.value,
        modelConfig: {
          provider: modelConfig.provider,
          apiKey: modelConfig.apiKey,
          baseURL: modelConfig.baseURL,
          model: modelConfig.model,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) {
      throw new Error('无法获取响应流');
    }

    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      const chunk = decoder.decode(value, { stream: true });
      buffer += chunk;

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmedLine = line.trim();

        if (!trimmedLine) continue;

        if (trimmedLine.startsWith('data: ')) {
          const jsonStr = trimmedLine.substring(6);
          try {
            const parsed = JSON.parse(jsonStr);
            await handleSSEEvent(parsed);
          } catch (e) {
            console.error('解析 SSE 事件失败:', e);
          }
        }
      }
    }

    isLoading.value = false;
    scrollToBottom();

  } catch (error: any) {
    console.error('[AiPanel] 审批处理失败:', error);
    isLoading.value = false;
    if (currentAIMessageIndex >= 0 && messages.value[currentAIMessageIndex]) {
      messages.value[currentAIMessageIndex].text = `错误: ${error.message || '审批处理失败'}`;
    }
    currentAIMessageIndex = -1;
  }
};

// 处理"全部批准"
const handleToolApprovalAll = () => {
  if (!pendingApproval.value) return;

  const toolName = pendingApproval.value.tool_call.name;
  console.log(`[AiPanel] 将 ${toolName} 添加到自动批准白名单`);

  // 添加到白名单
  autoApprovedTools.value.add(toolName);

  // 批准当前的工具调用
  handleToolApproval('approve');
};

// 智能滚动：用户手动上滚时不强制拉回底部
let userScrolledUp = false;

const onChatScroll = () => {
  const el = chatContainer.value;
  if (!el) return;
  // 距底部 80px 以内视为"在底部"
  const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  userScrolledUp = !atBottom;
};

// 滚动到底部（仅在用户未手动上滚时执行）
const scrollToBottom = (force = false) => {
  if (!force && userScrolledUp) return;
  nextTick(() => {
    if (chatContainer.value) {
      chatContainer.value.scrollTop = chatContainer.value.scrollHeight;
    }
  });
};

// 组件挂载时初始化
onMounted(async () => {
  console.log('🔄 AiPanel 组件挂载，初始化会话...');

  // 添加全局点击监听器（用于关闭菜单）
  document.addEventListener('click', handleClickOutside);

  // 加载工作区 Tab 列表
  loadTabs();
  console.log('📂 加载工作区列表:', workspaceTabs.value.length, '个工作区');

  // 如果传入了会话 ID，加载历史消息
  if (props.conversationIdProp) {
    console.log('📥 加载现有会话:', props.conversationIdProp);
    conversationId.value = props.conversationIdProp;
    await loadConversationHistory(props.conversationIdProp);
  } else {
    // 如果没有传入会话 ID，使用临时 ID，不创建数据库记录
    console.log('🆔 使用临时会话 ID，等待用户发送消息');
    conversationId.value = generateSessionId();
  }

  // 预启动 Agent Server
  try {
    await ensureAgentServerRunning();
  } catch (e) {
    console.warn('Agent Server 启动失败，将在发送消息时重试:', e);
  }
});

// 组件卸载时清理监听器
onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
});

// 监听会话 ID 变化
watch(() => props.conversationIdProp, async (newId) => {
  if (newId && newId !== conversationId.value) {
    // 切换到已有会话
    conversationId.value = newId;
    await loadConversationHistory(newId);
  } else if (newId === '') {
    // 切换到新的临时对话窗口
    console.log('🆕 切换到新的临时对话窗口');
    conversationId.value = generateSessionId();
    messages.value = [];
  }
});

// 加载会话历史消息
const loadConversationHistory = async (convId: string) => {
  try {
    const msgs = await getMessages(convId);
    console.log('✅ 加载历史消息:', msgs.length);

    // 转换为 UI 格式
    messages.value = msgs.map(m => {
      const msg: Message = {
        type: m.role === 'user' ? 'user' : 'ai',
        text: m.content,
        timestamp: new Date(m.createTime).getTime()
      };

      // 如果是 AI 消息，恢复思考过程
      if (m.role === 'assistant' && m.thinkingJson) {
        try {
          msg.thinking = JSON.parse(m.thinkingJson);
          msg.thinkingCollapsed = true;  // 默认折叠
        } catch (e) {
          console.error('解析思考过程失败:', e);
        }
      }

      return msg;
    });

    // 标记需要恢复上下文（第一次发送消息时会用到）
    // 滚动到底部
    scrollToBottom(true);
  } catch (error) {
    console.error('❌ 加载历史消息失败:', error);
    messages.value = [];
  }
};
</script>

<style scoped>
/* AI面板基础样式 */
.ai-panel {
  position: fixed;
  display: flex;
  flex-direction: column;
  background-color: var(--color-bg-primary);
  z-index: 1002;
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  box-shadow: -5px 0 25px rgba(0, 0, 0, 0.05);
  border-left: 1px solid var(--color-border);
}

/* 侧边栏模式 */
.ai-panel.sidebar-mode {
  position: relative;
  top: auto;
  right: auto;
  width: 100%;
  height: 100%;
  border-radius: 0;
  border: none;
  box-shadow: none;
  opacity: 1;
}

.ai-panel.sidebar-mode.open {
  right: auto;
}

/* 侧边栏模式下隐藏原有的关闭按钮，使用工具栏按钮控制 */
.ai-panel.sidebar-mode .panel-header .close-btn {
  display: none;
}

/* 侧边栏模式下的消息区域 - 充分利用空间 */
.ai-panel.sidebar-mode .chat-messages {
  padding: 0 16px 200px 16px;
  width: 100%;
  max-width: 100%;
}

/* 侧边栏模式下的输入框 */
.ai-panel.sidebar-mode .input-wrapper {
  left: 0;
  right: 0;
  width: 100%;
  padding: 16px;
}

.ai-panel.sidebar-mode .input-container {
  max-width: 100%;
}

/* 弹窗模式 */
.ai-panel.modal-mode {
  top: 20px;
  right: calc(-1 * clamp(400px, 30vw, 500px) - 20px);
  bottom: 20px;
  width: clamp(400px, 30vw, 500px);
  height: auto;
  max-width: 90vw;
  opacity: 0;
  border-radius: 34px;
  box-shadow: 0 12px 48px rgba(0, 0, 0, 0.15), 0 0 1px rgba(0,0,0,0.1);
  border: 1px solid rgba(0,0,0,0.08);
  /* 平滑的宽度过渡动画 */
  transition: width 0.4s cubic-bezier(0.16, 1, 0.3, 1), 
              right 0.3s cubic-bezier(0.16, 1, 0.3, 1),
              opacity 0.3s ease,
              top 0.4s cubic-bezier(0.16, 1, 0.3, 1),
              bottom 0.4s cubic-bezier(0.16, 1, 0.3, 1),
              border-radius 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.ai-panel.modal-mode.open {
  right: 20px;
  opacity: 1;
}

/* 展开模式 - 弹窗扩展为全屏 */
.ai-panel.modal-mode.expanded {
  top: 0;
  right: 0;
  bottom: 0;
  width: 100vw;
  max-width: 100vw;
  border-radius: 0;
  border: none;
  box-shadow: none;
}

/* 主页面模式 - 嵌入式显示 */
.ai-panel.main-mode {
  position: relative;
  top: auto;
  right: auto;
  bottom: auto;
  width: 100%;
  height: 100%;
  border-radius: 0;
  box-shadow: none;
  border: none;
  opacity: 1;
}

.ai-panel.main-mode .panel-header {
  display: none; /* 主页面模式下隐藏头部 */
}

/* Header */
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background-color: var(--color-bg-primary);
  user-select: none;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  position: relative;
}

.workspace-selector {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: background 0.2s;
}

.workspace-selector:hover {
  background: var(--color-bg-hover);
}

/* 工作区下拉菜单 */
.workspace-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  width: 320px;
  max-height: 400px;
  background: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  z-index: 9999;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.dropdown-header {
  padding: 12px 16px;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text-secondary);
  border-bottom: 1px solid var(--color-border);
}

.workspace-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.list-section-title {
  padding: 8px 12px 4px;
  font-size: 11px;
  font-weight: 600;
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.workspace-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.2s;
}

.workspace-item.active {
  background: var(--color-primary-light);
  color: var(--color-primary);
}

.workspace-item.active .workspace-name {
  color: var(--color-primary);
}

.workspace-item.active .check-icon {
  color: var(--color-primary);
}

.check-icon {
  flex-shrink: 0;
  margin-left: auto;
  color: var(--color-primary);
}

.workspace-item:hover {
  background: var(--color-bg-hover);
}

.workspace-info {
  flex: 1;
  min-width: 0;
}

.workspace-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.workspace-path {
  font-size: 11px;
  color: var(--color-text-tertiary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 2px;
}

.ai-avatar {
  width: 24px;
  height: 24px;
  background: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-icon {
  width: 14px;
  height: 14px;
  color: var(--color-primary);
}

.panel-header h2 {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
}

.chevron-icon {
  color: var(--color-text-tertiary);
}

.header-actions {
  display: flex;
  gap: 4px;
}

.icon-button {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--color-text-secondary);
  padding: 4px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s;
}

.icon-button:hover {
  background-color: var(--color-bg-tertiary);
  color: var(--color-text-primary);
}

/* Content */
.panel-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
}

.chat-container {
  flex: 1;
  overflow-y: auto;
  padding: 24px 24px 160px 24px;
  background-color: var(--color-bg-primary);

  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 3px;
    transition: background 0.3s ease;
  }

  &:hover::-webkit-scrollbar-thumb {
    background: var(--color-border);
  }

  &::-webkit-scrollbar-thumb:hover {
    background: var(--color-text-tertiary);
  }
}

/* 主页面模式下的聊天容器 */
.ai-panel.main-mode .chat-container {
  display: block;
  padding: 24px 0 0 0;
}

.conversation-header {
  text-align: center;
  font-size: 12px;
  color: var(--color-text-tertiary);
  margin-bottom: 24px;
}
.conversation-header .dot { margin: 0 4px; }

.chat-messages {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 100%;
  margin: 0 auto;
}

/* 主页面模式下限制消息宽度 */
.ai-panel.main-mode .chat-messages {
  max-width: 800px;
  width: 100%;
  padding: 0 32px 200px 32px;
}

/* User Message */
.message.user {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.message.user .message-content {
  background-color: var(--color-bg-secondary);
  color: var(--color-text-primary);
  padding: 10px 14px;
  border-radius: 20px;
  font-size: 15px;
  line-height: 1.5;
  max-width: 85%;
  word-break: break-word;
  overflow-wrap: break-word;
  white-space: pre-wrap;
}

.message-time {
  font-size: 11px;
  color: var(--color-text-tertiary);
  padding: 0 4px;
}

/* AI Message */
.message.ai-response {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}

/* 思考过程卡片 - 类似 Cursor 效果 */
.thinking-card {
  background: rgba(0, 0, 0, 0.02);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  overflow: hidden;
  transition: all 0.3s ease;
}

.thinking-card.collapsed {
  background: transparent;
  border: 1px dashed var(--color-border);
}

.thinking-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  cursor: pointer;
  user-select: none;
  transition: background-color 0.2s;
}

.thinking-header:hover {
  background-color: rgba(0, 0, 0, 0.03);
}

.thinking-card.collapsed .thinking-header {
  padding: 6px 12px;
}

.chevron {
  flex-shrink: 0;
  color: var(--color-text-tertiary);
  transition: transform 0.3s ease;
}

.chevron.expanded {
  transform: rotate(90deg);
}

.thinking-title {
  flex: 1;
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-secondary);
}

.thinking-badge {
  font-size: 11px;
  color: var(--color-text-tertiary);
  background: var(--color-bg-tertiary);
  padding: 2px 8px;
  border-radius: 10px;
}

.thinking-body {
  padding: 0 12px 12px 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.thinking-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.thinking-text-block {
  font-size: 13px;
  line-height: 1.6;
  color: var(--color-text-secondary);
  padding: 4px 0;
  white-space: pre-wrap;
  word-break: break-word;
}

.thinking-text-block.streaming {
  padding: 4px 0;
}

.thinking-text-block.streaming .wave-token {
  display: inline;
  opacity: 0;
  filter: blur(4px);
  animation: waveReveal 0.6s ease forwards;
}

@keyframes waveReveal {
  from {
    opacity: 0;
    filter: blur(4px);
  }
  to {
    opacity: 1;
    filter: blur(0);
  }
}

.section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 500;
  color: var(--color-text-secondary);
}

.section-icon {
  font-size: 14px;
}

/* 思考状态提示 */
.thinking-status {
  padding: 10px 12px;
  background: var(--color-bg-primary);
  border-radius: 8px;
  border: 1px solid var(--color-border);
  font-size: 13px;
  color: var(--color-text-secondary);
  font-style: italic;
  display: flex;
  align-items: center;
  gap: 8px;
}

.thinking-status::before {
  content: '⚙️';
  font-style: normal;
  animation: spin 2s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.animate-spin {
  animation: spin 1s linear infinite;
}

/* 节点列表 */
.node-item {
  padding: 8px;
  background: var(--color-bg-primary);
  border-radius: 8px;
  border: 1px solid var(--color-border);
}

.node-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.node-icon {
  font-size: 16px;
}

.node-name {
  flex: 1;
  color: var(--color-text-primary);
}

.node-status {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 10px;
  background: var(--color-bg-tertiary);
  color: var(--color-text-tertiary);
}

.node-status.running {
  background: rgba(59, 130, 246, 0.1);
  color: #3b82f6;
}

.node-status.completed {
  background: rgba(34, 197, 94, 0.1);
  color: #22c55e;
}

.node-status.failed {
  background: rgba(239, 68, 68, 0.1);
  color: #ef4444;
}

/* TODO 列表 */
.todo-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.todo-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  background: var(--color-bg-primary);
  border-radius: 6px;
  font-size: 13px;
  color: var(--color-text-secondary);
}

.todo-checkbox {
  width: 16px;
  height: 16px;
  border: 1.5px solid var(--color-border);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.todo-item.completed .todo-checkbox {
  background: #22c55e;
  border-color: #22c55e;
  color: white;
}

.todo-item.in_progress {
  background: rgba(59, 130, 246, 0.05);
}

.todo-item.in_progress .todo-checkbox {
  border-color: #3b82f6;
  background: rgba(59, 130, 246, 0.1);
}

.todo-item.completed .todo-text {
  text-decoration: line-through;
  color: var(--color-text-tertiary);
}

/* Todo 进度卡片（消息流底部） */
.todo-card {
  border: 1px solid var(--color-border);
  border-radius: 10px;
  overflow: hidden;
  background: var(--color-bg-primary);
  margin: 8px 0;
}

.todo-card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--color-border);
  cursor: pointer;
  user-select: none;
}

.todo-chevron {
  transition: transform 0.2s;
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}

.todo-chevron.expanded {
  transform: rotate(90deg);
}

.todo-card-icon { font-size: 14px; }

.todo-card-title {
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-primary);
}

.todo-card-progress {
  margin-left: auto;
  font-size: 12px;
  color: var(--color-text-tertiary);
  font-variant-numeric: tabular-nums;
}

.todo-progress-bar {
  width: 48px;
  height: 4px;
  border-radius: 2px;
  background: var(--color-bg-tertiary);
  overflow: hidden;
}

.todo-progress-fill {
  height: 100%;
  background: #22c55e;
  border-radius: 2px;
  transition: width 0.3s ease;
}

.todo-card-body {
  padding: 8px 14px 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.todo-card.collapsed .todo-card-body {
  display: none;
}

.todo-card.collapsed .todo-card-header {
  border-bottom: none;
}

.todo-card-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 5px 8px;
  border-radius: 6px;
  transition: background 0.2s;
}

.todo-card-item.in_progress {
  background: rgba(59, 130, 246, 0.06);
}

.todo-card-checkbox {
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.todo-empty-circle {
  width: 14px;
  height: 14px;
  border: 1.5px solid var(--color-border);
  border-radius: 50%;
  display: block;
}

.todo-card-text {
  font-size: 13px;
  color: var(--color-text-secondary);
  line-height: 1.4;
}

.todo-card-item.completed .todo-card-text {
  text-decoration: line-through;
  color: var(--color-text-tertiary);
}

.todo-card-item.in_progress .todo-card-text {
  color: #3b82f6;
  font-weight: 500;
}

/* 进度条 */
.progress-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.progress-text {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.progress-bar-wrapper {
  height: 6px;
  background: var(--color-bg-tertiary);
  border-radius: 3px;
  overflow: hidden;
}

.progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #3b82f6, #8b5cf6);
  transition: width 0.3s ease;
  border-radius: 3px;
}

/* 工具调用结果 */
.tool-result {
  padding: 8px;
  background: var(--color-bg-primary);
  border-radius: 8px;
  border: 1px solid var(--color-border);
}

.tool-name {
  font-size: 12px;
  font-weight: 500;
  color: var(--color-text-secondary);
  margin-bottom: 4px;
}

.tool-output {
  font-size: 12px;
  color: var(--color-text-tertiary);
  font-family: monospace;
  white-space: pre-wrap;
  word-break: break-all;
}

/* 待确认操作卡片 */
.pending-action-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: rgba(251, 191, 36, 0.1);
  border: 1px solid rgba(251, 191, 36, 0.3);
  border-radius: 12px;
}

.pending-icon {
  font-size: 24px;
  flex-shrink: 0;
}

.pending-content {
  flex: 1;
}

.pending-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
  margin-bottom: 4px;
}

.pending-description {
  font-size: 13px;
  color: var(--color-text-secondary);
}

.pending-actions {
  display: flex;
  gap: 8px;
}

.btn-cancel,
.btn-confirm {
  padding: 6px 16px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
}

.btn-cancel {
  background: var(--color-bg-secondary);
  color: var(--color-text-secondary);
}

.btn-cancel:hover {
  background: var(--color-bg-tertiary);
}

.btn-confirm {
  background: #3b82f6;
  color: white;
}

.btn-confirm:hover {
  background: #2563eb;
}

/* AI 最终响应 */
.markdown-content {
  color: var(--color-text-primary);
  font-size: 15px;
  line-height: 1.7;
  word-wrap: break-word;
}

/* Markdown styling */
.markdown-content :deep(p) {
  margin: 0 0 16px 0;
}

.markdown-content :deep(p:last-child) {
  margin-bottom: 0;
}

.markdown-content :deep(h1),
.markdown-content :deep(h2),
.markdown-content :deep(h3),
.markdown-content :deep(h4),
.markdown-content :deep(h5),
.markdown-content :deep(h6) {
  margin: 24px 0 12px 0;
  font-weight: 600;
  line-height: 1.4;
  color: var(--color-text-primary);
}

.markdown-content :deep(h1) { font-size: 1.875em; }
.markdown-content :deep(h2) { font-size: 1.5em; }
.markdown-content :deep(h3) { font-size: 1.25em; }

.markdown-content :deep(ul),
.markdown-content :deep(ol) {
  margin: 0 0 16px 0;
  padding-left: 28px;
}

.markdown-content :deep(li) {
  margin: 4px 0;
  line-height: 1.6;
}

.markdown-content :deep(code) {
  background: var(--color-bg-tertiary);
  color: var(--color-primary);
  padding: 0.2em 0.4em;
  border-radius: 3px;
  font-size: 0.9em;
  font-family: 'SFMono-Regular', Consolas, monospace;
}

.markdown-content :deep(pre) {
  background: var(--color-bg-secondary);
  border-radius: 6px;
  padding: 16px;
  margin: 16px 0;
  overflow-x: auto;
  line-height: 1.5;
}

/* 代码块包装器 */
.markdown-content :deep(.code-block-wrapper) {
  position: relative;
  margin: 16px 0;
}

.markdown-content :deep(.code-copy-btn) {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 4px 12px;
  font-size: 12px;
  background: var(--color-bg-tertiary);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
  z-index: 1;
}

.markdown-content :deep(.code-copy-btn:hover) {
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
}

.markdown-content :deep(.code-block-wrapper pre) {
  margin: 0;
}

.markdown-content :deep(pre code) {
  background: transparent;
  color: var(--color-text-secondary);
  padding: 0;
}

.markdown-content :deep(a) {
  color: var(--color-lian-ti);
  text-decoration: none;
  border-bottom: 1px solid var(--color-border);
}

.markdown-content :deep(strong) {
  font-weight: 600;
  color: var(--color-text-primary);
}

/* Response Actions */
.response-actions {
  display: flex;
  gap: 12px;
  margin-top: 8px;
}

.action-btn {
  background: none;
  border: none;
  color: var(--color-text-tertiary);
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 4px;
}

.action-btn:hover {
  background-color: var(--color-bg-tertiary);
  color: var(--color-text-secondary);
}

/* Empty State */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 50%;
  color: var(--color-text-tertiary);
  gap: 16px;
}
.empty-icon { font-size: 32px; margin-bottom: 8px; }
.empty-state h3 { font-size: 16px; color: var(--color-text-primary); font-weight: 500; }

.suggestion-chips {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  max-width: 280px;
}

.chip {
  background: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  padding: 8px 12px;
  border-radius: 8px;
  text-align: left;
  cursor: pointer;
  color: var(--color-text-primary);
  font-size: 13px;
  transition: all 0.2s;
}

.chip:hover {
  background-color: var(--color-bg-secondary);
  border-color: var(--color-border);
}

/* Input Area */
.input-wrapper {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 16px;
  background: linear-gradient(to top, var(--color-bg-primary) 80%, transparent);
}

/* 主页面模式下的输入框样式 */
.ai-panel.main-mode .input-wrapper {
  position: absolute;
  bottom: 0;
  left: 50%;
  right: auto;
  transform: translateX(-50%);
  max-width: 800px;
  width: calc(100% - 32px);
  padding: 20px 16px;
}

.input-container {
  background: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  box-shadow: 0 4px 16px rgba(0,0,0,0.08);
  border-radius: 30px;
  padding: 8px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: box-shadow 0.2s, border-color 0.2s;
}

/* 主页面模式下的输入容器 */
.ai-panel.main-mode .input-container {
  padding: 12px 16px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.12);
}

.input-container:focus-within {
  box-shadow: 0 6px 20px rgba(0,0,0,0.12);
  border-color: var(--color-border);
}

.input-tools-left {
  display: flex;
  align-items: center;
  gap: 4px;
}

.tool-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--color-text-tertiary);
  padding: 4px;
  border-radius: 4px;
  display: flex;
  align-items: center;
}
.tool-btn:hover { color: var(--color-text-primary); background: var(--color-bg-tertiary); }

.text-btn {
  font-size: 12px;
  font-weight: 500;
  color: var(--color-text-primary);
  padding: 4px 8px;
}

.text-btn.gray { color: var(--color-text-tertiary); }

.message-input {
  border: none;
  resize: none;
  outline: none;
  font-size: 15px;
  line-height: 1.5;
  padding: 4px;
  color: var(--color-text-primary);
  background: var(--color-bg-primary);
  max-height: 200px;
  font-family: inherit;

  &::-webkit-scrollbar {
    width: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: var(--color-border);
    border-radius: 2px;
  }
}

/* 主页面模式下的输入框 */
.ai-panel.main-mode .message-input {
  font-size: 16px;
  padding: 8px;
  min-height: 24px;
}

.message-input::placeholder { color: var(--color-text-tertiary); }

.input-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 4px;
}

.footer-left {
  display: flex;
  gap: 4px;
  align-items: center;
}

.send-circle-btn {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--color-bg-secondary);
  color: var(--color-text-tertiary);
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}

.send-circle-btn:not(:disabled) {
  background: var(--color-text-primary);
  color: var(--color-bg-primary);
}

.send-circle-btn:disabled {
  cursor: default;
  opacity: 0.5;
}

.stop-circle-btn {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #ef4444;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}

.stop-circle-btn:hover {
  background: #dc2626;
}

.stop-icon {
  width: 10px;
  height: 10px;
  background: white;
  border-radius: 1px;
}

/* Loading Animation */
.loading-indicator {
  display: flex;
  gap: 4px;
  padding: 8px 0;
}
.loading-dot {
  width: 6px;
  height: 6px;
  background: var(--color-text-tertiary);
  border-radius: 50%;
  animation: bounce 1.4s infinite ease-in-out both;
}
.loading-dot:nth-child(1) { animation-delay: -0.32s; }
.loading-dot:nth-child(2) { animation-delay: -0.16s; }

@keyframes bounce {
  0%, 80%, 100% { transform: scale(0); }
  40% { transform: scale(1); }
}

/* 历史记录弹窗 - 全局弹窗优先级最高 */
.history-popup-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.3);
  z-index: 20000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.history-popup {
  width: 480px;
  max-height: 500px;
  background: var(--color-bg-primary);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
  border: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.history-popup-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-bottom: 1px solid var(--color-border);
}

.history-popup-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.history-header-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.history-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.history-item {
  padding: 12px;
  margin-bottom: 4px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.history-item:hover {
  background: var(--color-bg-tertiary);
}

.history-item.active {
  background: var(--color-primary);
  color: white;
}

.history-item-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.history-title {
  font-size: 14px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.history-time {
  font-size: 12px;
  opacity: 0.7;
}

.history-empty {
  padding: 40px 20px;
  text-align: center;
  color: var(--color-text-tertiary);
  font-size: 14px;
}

/* =====================================================
   展开模式样式
   ===================================================== */

/* 展开模式主内容区 */
.expanded-main-content {
  display: flex;
  width: 100%;
  height: 100%;
  position: relative;
}

/* 展开模式聊天区域 */
.expanded-chat-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
}

/* 展开模式消息列表宽度限制 - 比输入框稍窄 */
.expanded-chat-area .chat-messages {
  max-width: 720px;
  width: 100%;
  margin: 0 auto;
}

/* 展开模式输入区域样式调整 */
.expanded-input-wrapper {
  max-width: 800px;
  margin: 0 auto;
  width: 100%;
}

/* 展开模式隐藏侧边栏头部 */
.ai-panel.expanded .panel-header {
  display: none;
}

/* 拓展面板 */
.extension-panel {
  width: 280px;
  flex-shrink: 0;
  border-left: 1px solid var(--color-border);
  background: var(--color-bg-secondary);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  padding-top: 12px;
}

.extension-section {
  /* 无分割线 */
}

.ext-section-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  cursor: pointer;
  color: var(--color-text-secondary);
  transition: all 0.15s;
  user-select: none;
}

.ext-section-header:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.ext-section-header svg:first-child {
  transition: transform 0.2s ease;
}

.ext-section-header svg.rotated {
  transform: rotate(90deg);
}

.ext-section-title {
  font-size: 13px;
  font-weight: 500;
}

.ext-section-content {
  max-height: 400px;
  overflow-y: auto;
}

.ext-section-placeholder {
  padding: 20px;
  text-align: center;
  font-size: 13px;
  color: var(--color-text-tertiary);
}

/* 拓展面板滑动动画 */
.slide-panel-enter-active,
.slide-panel-leave-active {
  transition: all 0.3s ease;
}

.slide-panel-enter-from,
.slide-panel-leave-to {
  width: 0;
  opacity: 0;
}

/* 展开模式悬浮工具栏 */
.expanded-floating-toolbar {
  position: fixed;
  top: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  z-index: 10001;
}

.expanded-toolbar-left {
  left: 16px;
}

.expanded-toolbar-right {
  right: 16px;
  flex-direction: column;
  transition: right 0.3s ease;
}

.expanded-toolbar-right.shifted {
  right: 296px;
}

/* 展开模式悬浮按钮 - 与 AiMainPage 保持一致 */
.expanded-floating-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-text-secondary);
  transition: all 0.2s;
}

.expanded-floating-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-primary);
}

.expanded-floating-btn.active {
  background: transparent;
  color: var(--color-primary);
}

/* 展开模式工作区下拉菜单 - 与 AiMainPage 保持一致 */
.expanded-dropdown {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background: var(--color-bg-secondary);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  color: var(--color-text-primary);
}

.expanded-dropdown:hover {
  background: var(--color-bg-hover);
}

.expanded-dropdown-label {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.expanded-dropdown-menu {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  width: 300px;
  max-height: 400px;
  background: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  overflow: hidden;
  z-index: 10002;
  display: flex;
  flex-direction: column;
}

.expanded-menu-header {
  padding: 12px 16px;
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  border-bottom: 1px solid var(--color-border);
}

.expanded-workspace-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.expanded-list-section-title {
  font-size: 11px;
  font-weight: 600;
  color: var(--color-text-tertiary);
  padding: 8px 8px 4px 8px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.expanded-workspace-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;
}

.expanded-workspace-item:hover {
  background: var(--color-bg-hover);
}

.expanded-workspace-item.active {
  background: var(--color-primary-subtle);
}

.expanded-workspace-info {
  flex: 1;
  min-width: 0;
}

.expanded-workspace-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.expanded-check-icon {
  color: var(--color-primary);
  flex-shrink: 0;
}

/* =====================================================
   统一的浮动工作区选择器样式
   ===================================================== */

/* 选择器容器 */
.floating-workspace-selector {
  position: fixed;
  top: 16px;
  left: 16px;
  z-index: 10001;
}

/* 侧边栏模式下的位置调整 - 与header按钮对齐 */
.floating-workspace-selector.sidebar-position {
  position: absolute;
  top: 12px;
  left: 12px;
}

/* 下拉框样式 - 与 AiMainPage 保持一致 */
.floating-dropdown {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background: var(--color-bg-secondary);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  color: var(--color-text-primary);
}

.floating-dropdown:hover {
  background: var(--color-bg-hover);
}

.floating-dropdown-label {
  font-size: 13px;
  font-weight: 500;
  max-width: 150px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 下拉菜单 */
.floating-dropdown-menu {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  width: 240px;
  max-height: 400px;
  background: var(--color-bg-primary);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  overflow: hidden;
  z-index: 10002;
  display: flex;
  flex-direction: column;
}

.floating-menu-header {
  padding: 12px 16px;
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  border-bottom: 1px solid var(--color-border);
}

.floating-workspace-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.floating-list-section-title {
  font-size: 11px;
  font-weight: 600;
  color: var(--color-text-tertiary);
  padding: 8px 8px 4px 8px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.floating-workspace-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;
  color: var(--color-text-secondary);
}

.floating-workspace-item:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.floating-workspace-item.active {
  background: var(--color-primary-subtle);
  color: var(--color-text-primary);
}

.floating-workspace-info {
  flex: 1;
  min-width: 0;
}

.floating-workspace-name {
  font-size: 13px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.floating-check-icon {
  color: var(--color-primary);
  flex-shrink: 0;
}

/* panel-header spacer */
.header-spacer {
  flex: 1;
}

/* 工作区菜单底部 */
.floating-menu-footer {
  padding: 8px;
}

.floating-menu-footer-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 10px 12px;
  background: transparent;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.15s;
}

.floating-menu-footer-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

/* 终端内容样式 */
.terminal-content {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-primary);
}

.terminal-area {
  height: 100%;
  background: var(--color-bg-primary);
}
</style>
