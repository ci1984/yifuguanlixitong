import { createRouter, createWebHistory } from 'vue-router'
import Home from './views/Home.vue'
import Test from './views/Test.vue'
import Config from './views/Config.vue'
import Outbound from './views/Outbound.vue'

// 路由配置
const routes = [
  {
    path: '/',
    name: 'Home',
    component: Home
  },
  {
    path: '/outbound',
    name: 'Outbound',
    component: Outbound
  },
  {
    path: '/test',
    name: 'Test',
    component: Test
  },
  {
    path: '/config',
    name: 'Config',
    component: Config
  }
]

// 创建路由实例
const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router