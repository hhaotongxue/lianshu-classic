<template>
  <div class="network-icon-container" ref="iconContainer">
    <svg viewBox="0 0 100 100" width="100%" height="100%">
      <!-- 中心节点 -->
      <circle
          cx="50"
          cy="50"
          r="12"
          :fill="colors.accent"
          style="filter: drop-shadow(0px 2px 3px rgba(0,0,0,0.1));"
      />

      <!-- 外部节点 -->
      <g v-for="(node, index) in nodes" :key="index">
        <!-- 连接线 -->
        <line
            :x1="50"
            :y1="50"
            :x2="node.cx"
            :y2="node.cy"
            :stroke="activeNodes.includes(index) ? node.color : '#E0E0E0'"
            stroke-width="2"
            stroke-linecap="round"
            :stroke-dasharray="activeNodes.includes(index) ? 'none' : '5,3'"
            style="transition: stroke 0.3s ease;"
        />
        <!-- 节点 -->
        <circle
            :cx="node.cx"
            :cy="node.cy"
            :r="activeNodes.includes(index) ? node.r + 2 : node.r"
            :fill="activeNodes.includes(index) ? node.color : '#F0F0F0'"
            style="transition: all 0.3s ease;"
            :style="{
            filter: activeNodes.includes(index)
              ? 'drop-shadow(0px 3px 5px rgba(0,0,0,0.2))'
              : 'drop-shadow(0px 1px 2px rgba(0,0,0,0.1))'
          }"
        />
      </g>
    </svg>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue';

const props = defineProps({
  size: {
    type: String,
    default: 'medium' // 'small', 'medium', 'large'
  },
  colorScheme: {
    type: String,
    default: 'orangeGradient' // 'warm', 'coral', 'sunset', 'vibrant', 'orange', 'orangeGradient'
  },
  isDarkTheme: {
    type: Boolean,
    default: false
  }
});

const colorSchemes = {
  warm: {
    primary: "#FF5E38",
    secondary: "#FFA26B",
    accent: "#FFD166",
    background: "transparent",
  },
  coral: {
    primary: "#FF5E5B",
    secondary: "#FF9B85",
    accent: "#FFCB69",
    background: "transparent",
  },
  sunset: {
    primary: "#F76E11",
    secondary: "#FF9F45",
    accent: "#FFBC80",
    background: "transparent",
  },
  vibrant: {
    primary: "#FF5757",
    secondary: "#7571F9",
    accent: "#FFD60A",
    background: "transparent",
  },
  orange: {
    primary: "#FF6B35",
    secondary: "#FF9F1C",
    accent: "#FFBF69",
    background: "transparent",
  },
  orangeGradient: {
    primary: "#FF4E00",
    secondary: "#FF8B00",
    accent: "#FFCA7A",
    background: "transparent",
  }
};

const colors = computed(() => {
  const scheme = colorSchemes[props.colorScheme];
  if (props.isDarkTheme) {
    return {
      ...scheme,
      background: 'transparent'
    };
  }
  return scheme;
});

// 根据截图调整节点位置
const nodes = [
  { cx: 25, cy: 25, r: 8, color: colors.value.primary, index: 0 },
  { cx: 75, cy: 25, r: 8, color: colors.value.secondary, index: 1 },
  { cx: 85, cy: 60, r: 8, color: colors.value.primary, index: 2 },
  { cx: 60, cy: 85, r: 8, color: colors.value.secondary, index: 3 },
  { cx: 25, cy: 75, r: 8, color: colors.value.primary, index: 4 },
  { cx: 15, cy: 50, r: 8, color: colors.value.secondary, index: 5 },
];

const activeNodes = ref([]);
let interval = null;

// 动画效果
const startAnimation = () => {
  interval = setInterval(() => {
    const randomNode = Math.floor(Math.random() * 6);
    activeNodes.value = activeNodes.value.includes(randomNode)
        ? activeNodes.value.filter(n => n !== randomNode)
        : [...activeNodes.value, randomNode];
  }, 800);
};

onMounted(() => {
  startAnimation();
});

onUnmounted(() => {
  if (interval) {
    clearInterval(interval);
  }
});
</script>

<style scoped>
.network-icon-container {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: transparent;
  transition: background-color 0.3s;
}

:deep(line), :deep(circle) {
  transition: all 0.3s ease;
}
</style>