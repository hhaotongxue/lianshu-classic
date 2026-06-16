import { createRouter, createWebHistory, createWebHashHistory } from 'vue-router';
import CultivationPage from '@/views/cultivation/CultivationPage.vue';
import KnowledgeBaseDetailPage from '@/views/cultivation/knowledge-base/KnowledgeBaseDetailPage.vue';
import DailyLogPage from '@/views/cultivation/daily-log/DailyLogPage.vue';
import WorldNewsPage from '@/views/cultivation/world-news/WorldNewsPage.vue';
import HomePage from '@/views/HomePage.vue';
import AiMainPage from '@/views/ai/AiMainPage.vue';

import CalendarPage from '@/views/cultivation/calendar/CalendarPage.vue';

const routes = [
  {
    path: '/',
    redirect: '/cultivation/home'
  },
  {
    path: '/tray-popup',
    name: 'TrayPopup',
    component: () => import('@/views/tray/TrayPopup.vue'),
    meta: { isTrayPopup: true, layout: 'none' }
  },
  {
    path: '/cultivation',
    name: 'Cultivation',
    component: CultivationPage,
    meta: { requiresAuth: true },
    children: [
      {
        path: '', // 空路径表示默认子路由
        redirect: '/cultivation/home'
      },
      {
        path: 'home',
        name: 'Home',
        component: HomePage
      },
      {
        path: 'knowledge-base/:id',
        name: 'BookDetail',
        component: KnowledgeBaseDetailPage,
        props: true
      },
      {
        path: 'world-news',
        name: 'WorldNews',
        component: WorldNewsPage
      },
      {
        path: 'flash',
        component: CalendarPage,
        children: [
          {
            path: '',
            name: 'FlashHome',
            component: () => import('@/views/cultivation/flash/FlashHome.vue')
          },
          {
            path: 'kanban',
            name: 'FlashKanban',
            component: () => import('@/views/cultivation/flash/FlashKanban.vue')
          },
          {
            path: 'full',
            name: 'FullCalendar',
            component: () => import('@/views/cultivation/calendar/FullCalendar.vue')
          },
          {
            path: 'day/:date',
            name: 'DayDetail',
            component: () => import('@/views/cultivation/calendar/DayDetail.vue'),
            props: true
          }
        ]
      },
      {
        path: 'daily-log',
        name: 'DailyLog',
        component: DailyLogPage
      },
      {
        path: 'tags',
        name: 'Tags',
        component: () => import('@/views/cultivation/tags/TagsPage.vue')
      },
      {
        path: 'favorites',
        name: 'Favorites',
        component: () => import('@/views/cultivation/favorites/FavoritesPage.vue')
      },
      {
        path: 'trajectory',
        name: 'Trajectory',
        component: () => import('@/views/cultivation/trajectory/TrajectoryPage.vue')
      },
      {
        path: 'knowledge-base',
        name: 'BookList',
        component: () => import('@/views/cultivation/knowledge-base/KnowledgeBaseListPage.vue')
      },
      {
        path: 'reading',
        name: 'ReadingShelf',
        component: () => import('@/views/cultivation/reading/ReadingShelfPage.vue')
      },
      {
        path: 'reading/:id',
        name: 'Reader',
        component: () => import('@/views/cultivation/reading/ReaderPage.vue'),
        props: true
      },
      {
        path: 'check-in',
        name: 'CheckIn',
        component: () => import('@/views/cultivation/check-in/CheckInPage.vue')
      },
      {
        path: 'check-in-settings',
        name: 'CheckInSettings',
        component: () => import('@/views/cultivation/check-in-settings/CheckInSettingsPage.vue')
      },
      {
        path: 'today-work',
        name: 'TodayWork',
        component: () => import('@/views/cultivation/today-work/TodayWorkPage.vue'),
        meta: { title: '今日工作' }
      },
      {
        path: 'ai-settings',
        name: 'AISettings',
        component: () => import('@/views/ai/views/AISettingsPage.vue'),
        meta: {
          title: 'AI 设置'
        }
      },
      {
        path: 'self-media',
        name: 'SelfMedia',
        component: () => import('@/views/cultivation/self-media/SelfMediaPage.vue'),
        meta: {
          title: '自媒体'
        }
      },
      {
        path: 'self-media/settings',
        name: 'SelfMediaSettings',
        component: () => import('@/views/cultivation/self-media/MediaStatsSettingsPage.vue'),
        meta: {
          title: '自媒体统计设置'
        }
      },
      {
        path: 'materials',
        name: 'GlobalMaterials',
        component: () => import('@/views/cultivation/materials/GlobalMaterialsPage.vue'),
        meta: {
          title: '素材库'
        }
      },
      {
        path: 'shuling',
        name: 'Shuling',
        component: () => import('@/views/ai/WorkspaceHomePage.vue'),
        meta: {
          title: '书灵'
        }
      },
      {
        path: 'pomodoro',
        name: 'Pomodoro',
        component: () => import('@/views/cultivation/pomodoro/PomodoroPage.vue'),
        meta: {
          title: '番茄钟'
        }
      }
    ]
  },
  {
    path: '/ai-main',
    name: 'AiMain',
    component: AiMainPage,
    meta: {
      title: 'AI 助手',
      requiresAuth: true
    }
  },
  {
    path: '/workspace-home',
    redirect: '/cultivation/shuling'
  }

];

// 检测是否在 Tauri 应用中运行（无论 dev 还是 production）
// Tauri 2.0 会在全局注入 __TAURI__ 对象
const isTauriApp = () => {
  const hasTauriGlobal = !!(window as any).__TAURI__;
  const protocol = window.location.protocol;
  const hostname = window.location.hostname;

  return hasTauriGlobal ||
    protocol === 'tauri:' ||
    hostname.includes('tauri.localhost');
};

const router = createRouter({
  // Tauri 应用使用 hash 路由，Web 浏览器使用 history 路由
  history: isTauriApp() ? createWebHashHistory() : createWebHistory(),
  routes
});

// 路由守卫简化：不再需要登录检查
router.beforeEach((_to, _from, next) => {
  next();
});

export default router;