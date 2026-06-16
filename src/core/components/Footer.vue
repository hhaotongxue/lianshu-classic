<template>
  <footer class="footer" :class="{ 'dark-theme': isDarkTheme }">
    <div class="footer-content">
      <div class="footer-section">
        <h3 class="footer-title">炼书</h3>
        <p class="footer-description">个人成长与社区平台，记录每一步修炼之路</p>
      </div>

      <div class="footer-section">
        <h3 class="footer-title">导航</h3>
        <ul class="footer-links">
          <li><router-link to="/">首页</router-link></li>
          <li><router-link to="/cultivation">闭关修炼</router-link></li>
          <li><router-link to="/multiverse/list">大千世界</router-link></li>
        </ul>
      </div>

      <div class="footer-section">
        <h3 class="footer-title">联系我们</h3>
        <ul class="footer-links">
          <li><a href="mailto:contact@lianshu.com">contact@lianshu.com</a></li>
          <li><a href="#">微信公众号：炼书平台</a></li>
        </ul>
      </div>
    </div>

    <div class="footer-bottom">
      <p>&copy; 2025 炼书 - 个人成长与社区平台</p>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { inject, Ref } from 'vue';

// 注入主题变量
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme');
</script>

<style scoped>
.footer {
  background-color: var(--color-bg-secondary);
  color: var(--color-text-secondary);
  padding-top: var(--spacing-2xl);
  transition: var(--transition-base);
}

.footer-content {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  padding: 0 var(--spacing-2xl) var(--spacing-2xl);
  gap: var(--spacing-xl);
}

.footer-section {
  flex: 1;
  min-width: 250px;
  margin-bottom: var(--spacing-lg);
}

.footer-title {
  color: var(--color-text-primary);
  margin-bottom: var(--spacing-base);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
}

.footer-description {
  line-height: var(--line-height-relaxed);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
}

.footer-links {
  list-style: none;
  padding: 0;
}

.footer-links li {
  margin-bottom: var(--spacing-sm);
}

.footer-links a {
  text-decoration: none;
  color: var(--color-text-secondary);
  transition: var(--transition-fast);
  font-size: var(--font-size-sm);
}

.footer-links a:hover {
  color: var(--color-primary);
}

.footer-bottom {
  text-align: center;
  padding: var(--spacing-lg);
  border-top: 1px solid var(--color-divider);
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
}

@media (max-width: 768px) {
  .footer-content {
    flex-direction: column;
    padding: 0 var(--spacing-base) var(--spacing-base);
  }

  .footer-section {
    margin-bottom: var(--spacing-xl);
  }
}
</style>