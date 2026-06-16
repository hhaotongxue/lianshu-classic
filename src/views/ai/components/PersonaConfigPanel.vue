<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue';
import { 
  User, 
  Brain, 
  PenTool, 
  Plus, 
  Trash2
} from 'lucide-vue-next';
import { ElMessage } from 'element-plus';

const props = withDefaults(defineProps<{
  embedded?: boolean;
}>(), {
  embedded: false
});

// 类型定义
interface MemoryItem {
  id: string;
  content: string;
  source?: string;
  type: 'general' | 'writing_style';
  createTime: number;
}

// 状态
const activeTab = ref<'memory' | 'writing_style'>('memory');
const personaDescription = ref('');
const isEditingPersona = ref(false);
const memories = ref<MemoryItem[]>([]);
const writingStyles = ref<MemoryItem[]>([]);

// 引用列表项以实现聚焦
const itemRefs = ref<HTMLElement[]>([]);

const setItemRef = (el: any) => {
  if (el) {
    itemRefs.value.push(el);
  }
};

// 初始化数据
onMounted(() => {
  // 模拟从本地存储加载
  const savedPersona = localStorage.getItem('user_persona_description');
  if (savedPersona) {
    personaDescription.value = savedPersona;
  }
  
  const savedMemories = localStorage.getItem('user_memories');
  if (savedMemories) {
    const parsed = JSON.parse(savedMemories);
    memories.value = parsed.filter((m: MemoryItem) => m.type === 'general');
    writingStyles.value = parsed.filter((m: MemoryItem) => m.type === 'writing_style');
  } else {
    // 默认示例数据
    memories.value = [
      { id: '1', content: '用户喜欢简洁明了的回答', type: 'general', createTime: Date.now() },
      { id: '2', content: '用户关注前端技术，特别是 Vue 和 TypeScript', type: 'general', createTime: Date.now() }
    ];
    writingStyles.value = [
      { id: '3', content: '使用幽默风趣的语言风格', type: 'writing_style', createTime: Date.now() },
      { id: '4', content: '代码示例需要包含详细注释', type: 'writing_style', createTime: Date.now() }
    ];
  }
});

// 保存所有数据
const saveData = () => {
  localStorage.setItem('user_persona_description', personaDescription.value);
  // 过滤掉空内容
  const validMemories = memories.value.filter(m => m.content.trim());
  const validStyles = writingStyles.value.filter(s => s.content.trim());
  const allItems = [...validMemories, ...validStyles];
  localStorage.setItem('user_memories', JSON.stringify(allItems));
};

// 个人画像相关
const savePersona = () => {
  saveData();
  isEditingPersona.value = false;
  ElMessage.success('个人画像已更新');
};

// 自动保存（失去焦点时触发）
const autoSave = () => {
  saveData();
};

// 记忆相关
const addMemory = async () => {
  memories.value.unshift({
    id: Date.now().toString(),
    content: '',
    type: 'general',
    createTime: Date.now()
  });
  
  // 尝试聚焦到新添加的元素
  // 注意：在实际DOM更新后，focus逻辑可能需要根据具体的ref列表管理方式调整
  // 这里的简化处理依赖于用户手动点击输入，或者我们稍后优化自动聚焦
};

const deleteMemory = (id: string) => {
  memories.value = memories.value.filter(m => m.id !== id);
  saveData();
  ElMessage.success('记忆已删除');
};

// 写作风格相关
const addStyle = async () => {
  writingStyles.value.unshift({
    id: Date.now().toString(),
    content: '',
    type: 'writing_style',
    createTime: Date.now()
  });
};

const deleteStyle = (id: string) => {
  writingStyles.value = writingStyles.value.filter(m => m.id !== id);
  saveData();
  ElMessage.success('写作风格已删除');
};
</script>

<template>
  <div class="persona-config-panel" :class="{ 'is-embedded': embedded }">
    <!-- 头部说明 -->
    <div class="panel-header" v-if="!embedded">
      <h3 class="panel-title">个人画像</h3>
      <p class="panel-desc">定制 AI 对你的了解（记忆），让它更懂你</p>
    </div>
    
    <!-- 嵌入模式下的简单标题 -->
    <div class="panel-header embedded-header" v-else>
       <div class="section-title">个人画像</div>
       <div class="section-desc">定制 AI 对你的了解（记忆），让它更懂你</div>
    </div>

    <div class="panel-content">
      <!-- 个人画像输入区 -->
      <section class="config-section">
        <div class="section-header">
          <div class="title-with-icon">
            <User class="section-icon" />
            <span class="section-title-text">个人简介</span>
          </div>
          <button v-if="!isEditingPersona" class="create-btn" @click="isEditingPersona = true">
            编辑
          </button>
        </div>
        
        <div class="persona-input-wrapper">
          <div v-if="!isEditingPersona" class="persona-display" :class="{ empty: !personaDescription }">
            {{ personaDescription || '暂无个人简介，点击编辑添加...' }}
          </div>
          <div v-else class="persona-editor">
            <textarea
              v-model="personaDescription"
              class="persona-textarea"
              placeholder="描述你自己，例如你的职业、兴趣、偏好等..."
              rows="4"
            ></textarea>
            <div class="editor-actions">
              <button class="action-btn cancel" @click="isEditingPersona = false">取消</button>
              <button class="action-btn save" @click="savePersona">保存</button>
            </div>
          </div>
        </div>
      </section>

      <!-- 记忆与风格 Tab 切换 -->
      <div class="tabs-container">
        <div class="tabs-header">
          <div 
            class="tab-item" 
            :class="{ active: activeTab === 'memory' }"
            @click="activeTab = 'memory'"
          >
            <Brain class="tab-icon" />
            <span>记忆</span>
          </div>
          <div 
            class="tab-item" 
            :class="{ active: activeTab === 'writing_style' }"
            @click="activeTab = 'writing_style'"
          >
            <PenTool class="tab-icon" />
            <span>写作风格</span>
          </div>
        </div>

        <div class="tab-content">
          <!-- 普通记忆列表 -->
          <div v-if="activeTab === 'memory'" class="tab-pane">
            <div class="section-actions">
              <button class="create-btn" @click="addMemory">
                <Plus class="btn-icon" />
                添加记忆
              </button>
            </div>
            
            <!-- 记忆列表 -->
            <div class="memory-list">
              <div v-if="memories.length === 0" class="empty-state">
                暂无记忆数据，点击右上角添加
              </div>
              <div 
                v-for="item in memories" 
                :key="item.id" 
                class="memory-item direct-input"
              >
                <textarea
                  v-model="item.content"
                  class="direct-textarea"
                  rows="1"
                  @blur="autoSave"
                  placeholder="请输入记忆内容..."
                ></textarea>
                <div class="item-actions">
                  <button class="icon-btn delete" @click="deleteMemory(item.id)" title="删除">
                    <Trash2 class="icon" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- 写作风格列表 -->
          <div v-if="activeTab === 'writing_style'" class="tab-pane">
            <div class="section-actions">
              <button class="create-btn" @click="addStyle">
                <Plus class="btn-icon" />
                添加风格
              </button>
            </div>

            <!-- 风格列表 -->
            <div class="memory-list">
              <div v-if="writingStyles.length === 0" class="empty-state">
                暂无写作风格数据，点击右上角添加
              </div>
              <div 
                v-for="item in writingStyles" 
                :key="item.id" 
                class="memory-item direct-input"
              >
                <textarea
                  v-model="item.content"
                  class="direct-textarea"
                  rows="1"
                  @blur="autoSave"
                  placeholder="请输入写作风格..."
                ></textarea>
                <div class="item-actions">
                  <button class="icon-btn delete" @click="deleteStyle(item.id)" title="删除">
                    <Trash2 class="icon" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.persona-config-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 24px;
  
  &.is-embedded {
    height: auto;
    gap: 16px;
    margin-top: 32px;
    border-top: 1px solid var(--color-border, #e5e7eb);
    padding-top: 32px;
    
    .panel-content {
      overflow-y: visible;
      padding-right: 0;
    }

    .embedded-header {
      margin-bottom: 8px;
        .section-title {
            font-size: 18px;
            font-weight: 600;
            color: var(--color-text-primary, #1f2937);
        }
        .section-desc {
            font-size: 14px;
            color: var(--color-text-secondary, #6b7280);
            margin-top: 4px;
        }
    }
  }
}

.panel-header {
  .panel-title {
    font-size: 20px;
    font-weight: 600;
    color: var(--color-text-primary, #1f2937);
    margin: 0 0 8px 0;
  }
  
  .panel-desc {
    font-size: 14px;
    color: var(--color-text-secondary, #6b7280);
    margin: 0;
  }
}

.panel-content {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 32px;
  padding-right: 8px; // 滚动条空间
}

.config-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  
  .title-with-icon {
    display: flex;
    align-items: center;
    gap: 8px;
    
    .section-icon {
      width: 20px;
      height: 20px;
      color: var(--color-primary, #f08080);
    }
    
    .section-title-text {
      font-size: 16px;
      font-weight: 600;
      color: var(--color-text-primary, #1f2937);
    }
  }
}

.create-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border: 1px solid var(--color-border, #e5e7eb);
  background-color: transparent;
  border-radius: 6px;
  font-size: 13px;
  color: var(--color-text-secondary, #6b7280);
  cursor: pointer;
  transition: all 0.2s;
  
  .btn-icon {
    width: 14px;
    height: 14px;
  }
  
  &:hover {
    color: var(--color-primary, #f08080);
    border-color: var(--color-primary, #f08080);
    background-color: rgba(240, 128, 128, 0.05);
  }
}

// 个人画像样式
.persona-input-wrapper {
  .persona-display {
    padding: 12px 16px;
    border-radius: 8px;
    background-color: var(--color-bg-secondary, #f9fafb);
    border: 1px solid var(--color-border, #e5e7eb);
    color: var(--color-text-primary, #1f2937);
    font-size: 14px;
    line-height: 1.6;
    min-height: 80px;
    white-space: pre-wrap;
    
    &.empty {
      color: var(--color-text-tertiary, #9ca3af);
      display: flex;
      align-items: center;
      justify-content: center;
      font-style: italic;
    }
  }
  
  .persona-textarea {
    width: 100%;
    padding: 12px 16px;
    border-radius: 8px;
    background-color: var(--color-bg-primary, #ffffff);
    border: 1px solid var(--color-primary, #f08080);
    color: var(--color-text-primary, #1f2937);
    font-size: 14px;
    line-height: 1.6;
    margin-bottom: 12px;
    resize: vertical;
    outline: none;
    font-family: inherit;
  }
}

.editor-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.action-btn {
  padding: 6px 16px;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
  border: 1px solid;
  transition: all 0.2s;
  
  &.cancel {
    background-color: transparent;
    border-color: var(--color-border, #e5e7eb);
    color: var(--color-text-secondary, #6b7280);
    
    &:hover {
      background-color: var(--color-bg-hover, #f3f4f6);
    }
  }
  
  &.save {
    background-color: var(--color-primary, #f08080);
    border-color: var(--color-primary, #f08080);
    color: white;
    
    &:hover {
      opacity: 0.9;
    }
  }
}

// Tab 切换样式
.tabs-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.tabs-header {
  display: flex;
  gap: 24px;
  border-bottom: 1px solid var(--color-border, #e5e7eb);
}

.tab-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 4px 12px;
  font-size: 15px;
  font-weight: 500;
  color: var(--color-text-secondary, #6b7280);
  cursor: pointer;
  position: relative;
  transition: all 0.2s;
  
  .tab-icon {
    width: 18px;
    height: 18px;
  }
  
  &:hover {
    color: var(--color-text-primary, #1f2937);
  }
  
  &.active {
    color: var(--color-primary, #f08080);
    
    &::after {
      content: '';
      position: absolute;
      bottom: -1px;
      left: 0;
      right: 0;
      height: 2px;
      background-color: var(--color-primary, #f08080);
    }
  }
}

.tab-pane {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.section-actions {
  display: flex;
  justify-content: flex-end;
}

// 列表样式
.memory-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.empty-state {
  padding: 32px;
  text-align: center;
  color: var(--color-text-tertiary, #9ca3af);
  font-size: 14px;
  background-color: var(--color-bg-secondary, #f9fafb);
  border-radius: 8px;
  border: 1px dashed var(--color-border, #e5e7eb);
}

.memory-item {
  padding: 0;
  background-color: var(--color-bg-secondary, #f9fafb);
  border-radius: 8px;
  border: 1px solid var(--color-border, #e5e7eb);
  transition: all 0.2s;
  
  &.direct-input {
    display: flex;
    align-items: flex-start;
    padding: 8px 12px;
    background-color: var(--color-bg-primary, #ffffff);
    
    &:focus-within {
      border-color: var(--color-primary, #f08080);
      box-shadow: 0 0 0 3px rgba(240, 128, 128, 0.1);
    }
  }
  
  .direct-textarea {
    flex: 1;
    border: none;
    background: transparent;
    font-family: inherit;
    font-size: 14px;
    line-height: 1.6;
    color: var(--color-text-primary, #1f2937);
    padding: 4px 0;
    resize: none;
    outline: none;
    min-height: 24px;
    
    &::placeholder {
      color: var(--color-text-tertiary, #9ca3af);
    }
  }
}

.item-actions {
  display: flex;
  gap: 4px;
  margin-left: 8px;
  opacity: 0; 
  transition: opacity 0.2s;
  flex-shrink: 0;
  padding-top: 4px;
}

.memory-item:hover .item-actions {
  opacity: 1;
}

.icon-btn {
  padding: 4px;
  border: none;
  background: transparent;
  border-radius: 4px;
  cursor: pointer;
  color: var(--color-text-secondary, #6b7280);
  display: flex;
  align-items: center;
  justify-content: center;
  
  .icon {
    width: 16px;
    height: 16px;
  }
  
  &:hover {
    background-color: var(--color-bg-hover, #e5e7eb);
    color: var(--color-text-primary, #1f2937);
  }
  
  &.delete:hover {
    color: #ef4444;
    background-color: #fee2e2;
  }
}
</style>
