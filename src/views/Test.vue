<template>
  <div class="test-container">
    <el-card class="test-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <span class="title">🧪 飞书 API 连接测试</span>
          <el-tag :type="testStatus === 'success' ? 'success' : testStatus === 'error' ? 'danger' : 'info'">
            {{ testStatus === 'success' ? '连接正常' : testStatus === 'error' ? '连接失败' : '未测试' }}
          </el-tag>
        </div>
      </template>

      <div class="test-content">
        <!-- 环境变量检查 -->
        <el-alert
          v-if="envStatus"
          :title="envStatus.success ? '✅ 环境变量配置正确' : '❌ 环境变量配置错误'"
          :type="envStatus.success ? 'success' : 'error'"
          :description="envStatus.message"
          show-icon
          :closable="false"
          class="status-alert"
        />

        <!-- 连接测试按钮 -->
        <div class="test-actions">
          <el-button
            type="primary"
            :loading="testing"
            @click="runTest"
            size="large"
          >
            {{ testing ? '测试中...' : '🚀 开始连接测试' }}
          </el-button>

          <el-button
            @click="clearResults"
            size="large"
          >
            🗑️ 清除结果
          </el-button>
        </div>

        <!-- 测试结果 -->
        <div v-if="testResults.length > 0" class="test-results">
          <h3>📋 测试结果</h3>
          <el-timeline>
            <el-timeline-item
              v-for="(result, index) in testResults"
              :key="index"
              :type="result.success ? 'success' : 'danger'"
              :icon="result.success ? 'SuccessFilled' : 'CircleCloseFilled'"
            >
              <div class="result-item">
                <h4>{{ result.title }}</h4>
                <p v-if="result.message" class="result-message">{{ result.message }}</p>
                <pre v-if="result.details" class="result-details">{{ formatDetails(result.details) }}</pre>
              </div>
            </el-timeline-item>
          </el-timeline>
        </div>

        <!-- 配置信息 -->
        <el-divider />
        <div class="config-info">
          <h3>⚙️ 配置信息</h3>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="App ID">
              {{ maskedConfig.appId || '未配置' }}
            </el-descriptions-item>
            <el-descriptions-item label="App Secret">
              {{ maskedConfig.appSecret ? '已配置' : '未配置' }}
            </el-descriptions-item>
            <el-descriptions-item label="App Token">
              {{ maskedConfig.appToken || '未配置' }}
            </el-descriptions-item>
            <el-descriptions-item label="Table ID">
              {{ maskedConfig.tableId || '未配置' }}
            </el-descriptions-item>
          </el-descriptions>
        </div>

        <!-- 帮助信息 -->
        <el-divider />
        <div class="help-info">
          <h3>💡 配置帮助</h3>
          <el-collapse>
            <el-collapse-item title="如何获取 App ID 和 App Secret？" name="1">
              <ol>
                <li>访问 <a href="https://open.feishu.cn/" target="_blank">飞书开放平台</a></li>
                <li>创建企业自建应用</li>
                <li>在应用详情页的 "凭证与基础信息" 中找到 App ID</li>
                <li>点击 "App Secret" 旁边的 "重置" 获取新的 Secret</li>
                <li>在 "权限管理" 中添加以下权限：
                  <ul>
                    <li>bitable:app (查看、评论和管理多维表格)</li>
                    <li>drive:drive (查看云文档)</li>
                  </ul>
                </li>
              </ol>
            </el-collapse-item>

            <el-collapse-item title="如何获取 App Token 和 Table ID？" name="2">
              <ol>
                <li>打开您的飞书多维表格</li>
                <li>在浏览器中按 F12 打开开发者工具</li>
                <li>在 Console 中执行以下代码：
                  <el-tag type="info" class="code-tag">
                    window.location.href.split('/')[6] // 获取 App Token
                  </el-tag>
                </li>
                <li>在 Network 标签页中查找包含 table_id 的请求</li>
                <li>或者使用以下 API 获取表格列表：
                  <el-tag type="info" class="code-tag">
                    GET https://open.feishu.cn/open-apis/bitable/v1/apps/{app_token}/tables
                  </el-tag>
                </li>
              </ol>
            </el-collapse-item>
          </el-collapse>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { SuccessFilled, CircleCloseFilled } from '@element-plus/icons-vue'
import {
  testEnvironmentVariables,
  testTokenConnection,
  testTableConnection,
  runFullConnectionTest
} from '../utils/test-api.js'
import { mergeConfig as loadMergedConfig, getConfigStatus } from '../utils/config.js'

// 响应式数据
const testing = ref(false)
const testStatus = ref('idle') // idle, testing, success, error
const testResults = ref([])
const envStatus = ref(null)

// 配置信息
const maskedConfig = computed(() => {
  const appId = import.meta.env.VITE_APP_ID
  const appSecret = import.meta.env.VITE_APP_SECRET
  const appToken = import.meta.env.VITE_APP_TOKEN
  const tableId = import.meta.env.VITE_TABLE_ID

  return {
    appId: appId ? `${appId.substring(0, 8)}...` : null,
    appSecret: appSecret && appSecret !== 'your_app_secret_here',
    appToken: appToken ? `${appToken.substring(0, 8)}...` : null,
    tableId: tableId ? `${tableId.substring(0, 8)}...` : null
  }
})

// 组件挂载时检查环境变量
onMounted(() => {
  checkEnvironment()
})

/**
 * 检查配置（环境变量 + 本地存储）
 */
function checkEnvironment() {
  // 检查环境变量
  const envResult = testEnvironmentVariables()

  // 检查合并配置（环境变量 + 本地存储）
  const mergedConfig = loadMergedConfig()
  const configStatus = getConfigStatus(mergedConfig)

  envStatus.value = {
    success: configStatus.complete,
    message: configStatus.complete
      ? `✅ 配置完整 (${configStatus.percentage}%)`
      : `❌ 配置不完整 (${configStatus.percentage}%) - 缺少: ${configStatus.missing.join(', ')}`
  }
}

/**
 * 运行完整测试
 */
async function runTest() {
  testing.value = true
  testStatus.value = 'testing'
  testResults.value = []

  try {
    // 1. 配置检查
    const mergedConfig = loadMergedConfig()
    const configStatus = getConfigStatus(mergedConfig)

    testResults.value.push({
      title: '🔧 配置检查',
      success: configStatus.complete,
      message: configStatus.complete
        ? `配置完整 (${configStatus.percentage}%)`
        : `配置不完整 (${configStatus.percentage}%) - 缺少: ${configStatus.missing.join(', ')}`,
      details: configStatus.complete ? mergedConfig : null
    })

    if (!configStatus.complete) {
      throw new Error('配置不完整，请先到配置页面完成设置')
    }

    // 2. Token 获取测试
    const tokenResult = await testTokenConnection()
    testResults.value.push({
      title: '🔑 Token 获取',
      success: tokenResult.success,
      message: tokenResult.success ? 'Token 获取成功' : `Token 获取失败: ${tokenResult.error}`,
      details: tokenResult.success ? {
        tokenLength: tokenResult.token.length,
        tokenPrefix: tokenResult.token.substring(0, 50) + '...'
      } : null
    })

    if (!tokenResult.success) {
      testStatus.value = 'error'
      return
    }

    // 3. 表格连接测试
    const tableResult = await testTableConnection()
    testResults.value.push({
      title: '📊 表格连接',
      success: tableResult.success,
      message: tableResult.success ? '表格连接成功' : `表格连接失败: ${tableResult.error}`,
      details: tableResult.success ? {
        totalRecords: tableResult.data.total || 0,
        currentRecords: tableResult.data.items?.length || 0,
        fields: tableResult.data.items?.[0]?.fields ? Object.keys(tableResult.data.items[0].fields) : null
      } : null
    })

    if (tableResult.success) {
      testStatus.value = 'success'
      ElMessage.success('🎉 飞书 API 连接测试全部通过！')
    } else {
      testStatus.value = 'error'
    }

  } catch (error) {
    testStatus.value = 'error'
    testResults.value.push({
      title: '❌ 测试异常',
      success: false,
      message: `测试过程中发生异常: ${error.message}`,
      details: error.stack
    })

    ElMessage.error('测试失败，请查看详细结果')
  } finally {
    testing.value = false
  }
}

/**
 * 清除测试结果
 */
function clearResults() {
  testResults.value = []
  testStatus.value = 'idle'
  ElMessage.info('测试结果已清除')
}

/**
 * 格式化详情信息
 */
function formatDetails(details) {
  if (!details) return ''
  return JSON.stringify(details, null, 2)
}
</script>

<style scoped>
.test-container {
  max-width: 1000px;
  margin: 0 auto;
  padding: 20px;
}

.test-card {
  border-radius: 8px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.status-alert {
  margin-bottom: 20px;
}

.test-actions {
  display: flex;
  gap: 12px;
  margin-bottom: 30px;
  justify-content: center;
}

.test-results {
  margin: 20px 0;
}

.test-results h3 {
  margin-bottom: 15px;
  color: #303133;
}

.result-item h4 {
  margin: 0 0 8px 0;
  font-weight: 600;
  color: #606266;
}

.result-message {
  margin: 0 0 8px 0;
  color: #606266;
  line-height: 1.5;
}

.result-details {
  background: #f5f7fa;
  padding: 12px;
  border-radius: 4px;
  border-left: 4px solid #409eff;
  font-size: 12px;
  line-height: 1.4;
  color: #606266;
  max-height: 200px;
  overflow-y: auto;
}

.config-info h3,
.help-info h3 {
  margin-bottom: 15px;
  color: #303133;
}

.code-tag {
  font-family: monospace;
  font-size: 12px;
  margin: 5px 0;
  display: inline-block;
}

.help-info ol {
  padding-left: 20px;
}

.help-info li {
  margin: 8px 0;
  line-height: 1.6;
}

.help-info ul {
  margin-left: 20px;
}

.help-info a {
  color: #409eff;
  text-decoration: none;
}

.help-info a:hover {
  text-decoration: underline;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .test-container {
    padding: 10px;
  }

  .test-actions {
    flex-direction: column;
  }

  .test-actions .el-button {
    width: 100%;
  }
}
</style>