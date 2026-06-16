<template>
  <div class="kanban-card" :class="'border-' + flash.status">
    <div class="kanban-card-header">
      <!-- Title parsed from markdown, or fallback -->
      <span class="kanban-title">{{ title }}</span>
    </div>
    
    <div class="kanban-meta">
      <span class="kanban-time" v-if="flash.taskDate">
        <Calendar :size="12" /> {{ flash.taskDate }}
      </span>
      <span class="kanban-time" v-else>
        <Clock :size="12" /> {{ formatTime(flash.createTime) }}
      </span>
    </div>

    <!-- Tags -->
    <div class="kanban-tags" v-if="flash.tags && flash.tags.length > 0">
      <span 
        v-for="tag in flash.tags.slice(0, 3)" 
        :key="tag.id"
        class="kanban-tag"
        :style="{ backgroundColor: getTagDisplayColor(tag.color) + '20', color: getTagDisplayColor(tag.color) }"
      >
        {{ tag.name }}
      </span>
      <span class="kanban-tag" v-if="flash.tags.length > 3">...</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Calendar, Clock } from 'lucide-vue-next';
import type { Flash } from '@/api/trajectory/flash/flashData';

const props = defineProps<{
  flash: any; // FlashWithTags
}>();

const title = computed(() => {
  if (props.flash.title) return props.flash.title;
  // Parse from content JSON or MD
  const text = props.flash.contentMd || '';
  const firstLine = text.split('\n').map(l => l.trim()).filter(l => l)[0] || '无内容';
  // Strip markdown formatting if any
  return firstLine.replace(/^[#*>-]+\s*/, '').substring(0, 30);
});

const formatTime = (timeStr: string | Date | undefined): string => {
  if (!timeStr) return '';
  const date = new Date(timeStr);
  return `${date.getMonth() + 1}-${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

const colorBlockColors = [
  { name: 'gray', bg: '#9CA3AF' },
  { name: 'blue', bg: '#3B82F6' },
  { name: 'cyan', bg: '#22D3EE' },
  { name: 'green', bg: '#4ADE80' },
  { name: 'lime', bg: '#A3E635' },
  { name: 'yellow', bg: '#FACC15' },
  { name: 'cream', bg: '#FDE047' },
  { name: 'orange', bg: '#FB923C' },
  { name: 'pink', bg: '#F472B6' },
  { name: 'purple', bg: '#C084FC' },
  { name: 'red', bg: '#F87171' },
];

const getTagDisplayColor = (color: string | undefined) => {
  if (!color) return '#6b7280';
  if (color.startsWith('#')) return color;
  const match = colorBlockColors.find(c => c.name === color);
  return match ? match.bg : '#6b7280';
};
</script>

<style scoped>
.kanban-card {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 12px;
  cursor: grab;
  margin-bottom: 8px;
  box-shadow: 0 1px 2px rgba(0,0,0,0.05);
  transition: all 0.2s;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.kanban-card:active {
  cursor: grabbing;
}

.kanban-card:hover {
  box-shadow: 0 4px 12px rgba(0,0,0,0.08);
  border-color: var(--color-primary);
}

.kanban-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.kanban-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 11px;
  color: var(--color-text-tertiary);
}

.kanban-time {
  display: flex;
  align-items: center;
  gap: 4px;
}

.kanban-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
}

.kanban-tag {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 500;
}

.border-todo { border-left: 3px solid #9CA3AF; }
.border-in_progress { border-left: 3px solid #F59E0B; }
.border-done { border-left: 3px solid #10B981; }
</style>
