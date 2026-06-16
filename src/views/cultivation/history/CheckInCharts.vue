<template>
  <div class="trend-section">
    <div class="section-header">
      <h2>打卡趋势</h2>
      <div class="period-toggle">
        <button 
          v-for="period in ['7天', '30天']" 
          :key="period"
          :class="['period-btn', { active: trendPeriod === period }]"
          @click="$emit('period-change', period)"
        >
          {{ period }}
        </button>
      </div>
    </div>
    
    <div class="trend-chart">
      <div ref="trendChart" class="echart-container"></div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, watch, nextTick, defineProps, defineEmits } from 'vue';
import * as echarts from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { 
  TitleComponent, 
  TooltipComponent, 
  LegendComponent, 
  GridComponent 
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

// 注册必要的组件
echarts.use([
  LineChart,
  TitleComponent, 
  TooltipComponent, 
  LegendComponent, 
  GridComponent,
  CanvasRenderer
]);

// 定义props
const props = defineProps({
  trendPeriod: {
    type: String,
    default: '7天'
  }
});

// 定义事件
defineEmits(['period-change']);

// 图表引用
const trendChart = ref(null);
let chartInstance = null;

// 初始化图表
const initChart = () => {
  if (!trendChart.value) return;
  
  // 如果已经存在图表实例，先销毁
  if (chartInstance) {
    chartInstance.dispose();
  }
  
  // 创建新的图表实例
  chartInstance = echarts.init(trendChart.value);
  
  // 根据选择的时间段生成数据
  const days = props.trendPeriod === '7天' ? 7 : 30;
  const data = {
    'lian-ti': Array.from({length: days}, () => Math.floor(Math.random() * 5) + 1),
    'lian-shu': Array.from({length: days}, () => Math.floor(Math.random() * 5) + 1),
    'lian-shen': Array.from({length: days}, () => Math.floor(Math.random() * 5) + 1)
  };
  
  const option = {
    tooltip: {
      trigger: 'axis'
    },
    legend: {
      data: ['炼体', '炼技', '炼神'],
      textStyle: {
        color: '#666'
      }
    },
    grid: {
      top: 40,
      right: 20,
      bottom: 20,
      left: 40,
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: Array.from({length: days}, (_, i) => (i + 1).toString()),
      axisLine: {
        lineStyle: {
          color: '#ccc'
        }
      }
    },
    yAxis: {
      type: 'value',
      axisLine: {
        show: false
      },
      axisTick: {
        show: false
      },
      splitLine: {
        lineStyle: {
          color: '#eee'
        }
      }
    },
    series: [
      {
        name: '炼体',
        type: 'line',
        stack: '总量',
        data: data['lian-ti'],
        smooth: true,
        lineStyle: {
          color: '#FF7858'
        },
        itemStyle: {
          color: '#FF7858'
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [{
              offset: 0, color: 'rgba(255, 120, 88, 0.3)'
            }, {
              offset: 1, color: 'rgba(255, 120, 88, 0.05)'
            }]
          }
        }
      },
      {
        name: '炼技',
        type: 'line',
        stack: '总量',
        data: data['lian-shu'],
        smooth: true,
        lineStyle: {
          color: '#FFA26B'
        },
        itemStyle: {
          color: '#FFA26B'
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [{
              offset: 0, color: 'rgba(255, 162, 107, 0.3)'
            }, {
              offset: 1, color: 'rgba(255, 162, 107, 0.05)'
            }]
          }
        }
      },
      {
        name: '炼神',
        type: 'line',
        stack: '总量',
        data: data['lian-shen'],
        smooth: true,
        lineStyle: {
          color: '#FFD166'
        },
        itemStyle: {
          color: '#FFD166'
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [{
              offset: 0, color: 'rgba(255, 209, 102, 0.3)'
            }, {
              offset: 1, color: 'rgba(255, 209, 102, 0.05)'
            }]
          }
        }
      }
    ]
  };
  
  chartInstance.setOption(option);
  
  // 监听窗口大小变化，调整图表大小
  window.addEventListener('resize', () => {
    chartInstance && chartInstance.resize();
  });
};

// 监听trendPeriod变化，重新初始化图表
watch(() => props.trendPeriod, () => {
  nextTick(() => {
    initChart();
  });
});

// 组件挂载后初始化图表
onMounted(() => {
  nextTick(() => {
    initChart();
  });
});
</script>

<style scoped>
.trend-section {
  flex: 0 0 20%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.section-header h2 {
  font-size: 1.3rem;
  color: #333;
}

.period-toggle {
  display: flex;
  background-color: #f0f0f0;
  border-radius: 4px;
  padding: 0.2rem;
}

.period-btn {
  padding: 0.3rem 0.6rem;
  border-radius: 4px;
  border: none;
  background: none;
  font-size: 0.8rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.period-btn.active {
  background-color: white;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.trend-chart {
  flex-grow: 1;
  background-color: white;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
  padding: 1rem;
}

.echart-container {
  width: 100%;
  height: 100%;
}

/* 暗黑模式样式 */
:root.dark .section-header h2 {
  color: #f0f0f0;
}

:root.dark .period-toggle {
  background-color: #333;
}

:root.dark .period-btn.active {
  background-color: #2a2a2a;
}

:root.dark .trend-chart {
  background-color: #2a2a2a;
  border-color: #3a3a3a;
}
</style>