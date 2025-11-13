<template>
  <div class="home-container">
    <div class="header">
      <h1 class="title">飞书库存管理系统</h1>
      <p class="subtitle">商品入库管理</p>
      <div class="nav-links">
        <el-button @click="$router.push('/')" type="primary" plain>
          🏠 入库管理
        </el-button>
        <el-button @click="$router.push('/outbound')" type="warning" plain>
          📦 出库管理
        </el-button>
        <el-button @click="$router.push('/config')" type="info" plain>
          ⚙️ 系统配置
        </el-button>
        <el-button @click="$router.push('/test')" type="success" plain>
          🧪 连接测试
        </el-button>
      </div>
    </div>

    <div class="main-content">
      <InForm />
    </div>

    <div class="footer">
      <p>&copy; 2024 飞书库存管理系统 - 基于 Vue 3 + Element Plus</p>
    </div>
  </div>
</template>

<script setup>
import InForm from '../components/InForm.vue'
</script>

<style scoped>
.home-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.header {
  text-align: center;
  color: white;
  margin-bottom: 30px;
}

.title {
  font-size: 2.5rem;
  font-weight: 700;
  margin-bottom: 10px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

.subtitle {
  font-size: 1.2rem;
  opacity: 0.9;
  font-weight: 300;
  margin-bottom: 20px;
}

.nav-links {
  display: flex;
  gap: 12px;
  justify-content: center;
}

.main-content {
  flex: 1;
  display: flex;
  align-items: flex-start;
  justify-content: center;
}

.footer {
  text-align: center;
  color: white;
  opacity: 0.8;
  margin-top: 30px;
  font-size: 0.9rem;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .home-container {
    padding: 10px;
  }

  .title {
    font-size: 2rem;
  }

  .subtitle {
    font-size: 1rem;
  }

  .nav-links {
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .nav-links .el-button {
    width: 200px;
  }
}

@media (max-width: 480px) {
  .title {
    font-size: 1.5rem;
  }

  .subtitle {
    font-size: 0.9rem;
  }
}
</style>