<template>
  <div class="outbound-container">
    <div class="header">
      <h1 class="title">商品出库管理</h1>
      <p class="subtitle">库存出库操作</p>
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
      <OutForm />
    </div>
  </div>
</template>

<script setup>
import OutForm from '../components/OutForm.vue'
</script>

<style scoped>
.outbound-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.header {
  text-align: center;
  margin-bottom: 40px;
  color: white;
}

.title {
  font-size: 2.5rem;
  font-weight: 700;
  margin-bottom: 10px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

.subtitle {
  font-size: 1.2rem;
  margin-bottom: 30px;
  opacity: 0.9;
}

.nav-links {
  display: flex;
  justify-content: center;
  gap: 16px;
  flex-wrap: wrap;
}

.nav-links .el-button {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: white;
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;
}

.nav-links .el-button:hover {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.3);
  transform: translateY(-2px);
}

.main-content {
  display: flex;
  justify-content: center;
  align-items: flex-start;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .outbound-container {
    padding: 15px;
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

  .outbound-container {
    padding: 10px;
  }
}
</style>