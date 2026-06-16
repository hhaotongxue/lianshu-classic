<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';

const props = defineProps({
  startVal: {
    type: Number,
    default: 0
  },
  endVal: {
    type: Number,
    required: true
  },
  duration: {
    type: Number,
    default: 2000
  },
  formatter: {
    type: Function,
    default: (val: number) => val.toFixed(0)
  }
});

const isReady = ref(false);

// Format the final value string
// e.g., "+20" or "1.5k"
const formattedString = computed(() => {
  return props.formatter(props.endVal);
});

// Split into characters for individual handling
const chars = computed(() => {
  return formattedString.value.split('');
});

// Check if a character is a digit
const isDigit = (char: string) => {
  return /^\d$/.test(char);
};

// Start animation after mount
onMounted(() => {
  // Small delay to ensure render before transitioning
  setTimeout(() => {
    isReady.value = true;
  }, 50);
});

// Reset if endVal changes
watch(() => props.endVal, () => {
  isReady.value = false;
  setTimeout(() => {
    isReady.value = true;
  }, 50);
});
</script>

<template>
  <div class="rolling-number">
    <template v-for="(char, index) in chars" :key="index">
      <!-- Non-digit characters (static) -->
      <span v-if="!isDigit(char)" class="static-char">{{ char }}</span>
      
      <!-- Digit characters (rolling) -->
      <div v-else class="digit-column-wrapper">
        <div 
          class="digit-column"
          :style="{ 
            transform: isReady ? `translateY(-${parseInt(char) * 10}%)` : 'translateY(0)',
            transition: `transform ${duration}ms cubic-bezier(0.34, 1.56, 0.64, 1)`,
            transitionDelay: `${index * 200}ms`
          }"
        >
          <div v-for="n in 10" :key="n" class="digit">{{ n - 1 }}</div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.rolling-number {
  display: inline-flex;
  align-items: center;
  white-space: nowrap;
  line-height: 1; /* Ensure tight fitting */
}

.static-char {
  display: inline-block;
}

.digit-column-wrapper {
  display: inline-block;
  height: 1em; /* Matches current font size */
  line-height: 1em;
  overflow: hidden;
  position: relative;
  vertical-align: bottom; /* Align with baseline */
}

.digit-column {
  display: flex;
  flex-direction: column;
  /* Will be animated via inline style */
}

.digit {
  height: 1em;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
