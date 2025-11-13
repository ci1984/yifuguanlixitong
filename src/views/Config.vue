<template>
  <div class="config-container">
    <el-card class="config-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <span class="title">⚙️ 飞书配置管理</span>
          <el-tag :type="configComplete ? 'success' : 'warning'">
            {{ configComplete ? '配置完整' : '需要配置' }}
          </el-tag>
        </div>
      </template>

      <div class="config-content">
        <!-- 配置状态提示 -->
        <el-alert
          v-if="configComplete"
          title="✅ 配置状态良好"
          type="success"
          description="所有飞书应用配置信息已填写完整，可以正常使用系统功能。"
          show-icon
          :closable="false"
          class="status-alert"
        />

        <el-alert
          v-else
          title="⚠️ 配置不完整"
          type="warning"
          description="请填写完整的飞书应用配置信息以确保系统正常运行。"
          show-icon
          :closable="false"
          class="status-alert"
        />

        <!-- 配置表单 -->
        <el-form
          ref="formRef"
          :model="formData"
          :rules="formRules"
          label-width="140px"
          label-position="left"
          class="config-form"
        >
          <!-- App ID -->
          <el-form-item label="App ID" prop="appId">
            <el-input
              v-model="formData.appId"
              placeholder="例如: cli_xxxxxxxxxxxxxxxx"
              clearable
              maxlength="50"
              show-word-limit
            />
            <div class="field-help">
              从飞书开放平台的应用详情页获取
            </div>
          </el-form-item>

          <!-- App Secret -->
          <el-form-item label="App Secret" prop="appSecret">
            <el-input
              v-model="formData.appSecret"
              type="password"
              placeholder="例如: xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              show-password
              clearable
              maxlength="100"
            />
            <div class="field-help">
              在飞书开放平台重置后获取，请妥善保管
            </div>
          </el-form-item>

          <!-- App Token -->
          <el-form-item label="Base App Token" prop="appToken">
            <el-input
              v-model="formData.appToken"
              placeholder="例如: bascxxxxxxx 或 Mxxxxxxxxx"
              clearable
              maxlength="50"
              show-word-limit
            />
            <div class="field-help">
              飞书多维表格的应用令牌，支持 basc 或 M 开头格式
            </div>
          </el-form-item>

          <!-- Table ID -->
          <el-form-item label="Table ID" prop="tableId">
            <el-input
              v-model="formData.tableId"
              placeholder="例如: tblxxxxxxxxxxxxxxxxxxxxxx"
              clearable
              maxlength="50"
              show-word-limit
            />
            <div class="field-help">
              多维表格中具体工作表的ID
            </div>
          </el-form-item>

          <!-- 操作按钮 -->
          <el-form-item>
            <el-button
              type="primary"
              :loading="saving"
              @click="saveConfig"
              size="large"
            >
              {{ saving ? '保存中...' : '💾 保存配置' }}
            </el-button>

            <el-button
              @click="loadConfig"
              size="large"
            >
              📥 重新加载
            </el-button>

            <el-button
              @click="clearConfig"
              size="large"
              type="danger"
              plain
            >
              🗑️ 清除配置
            </el-button>

            <el-button
              type="success"
              @click="testConfig"
              :loading="testing"
              size="large"
              plain
            >
              🧪 测试连接
            </el-button>
          </el-form-item>
        </el-form>

        <!-- 配置说明 -->
        <el-divider />
        <div class="config-guide">
          <h3>📖 配置指南</h3>

          <el-collapse>
            <el-collapse-item title="1. 创建飞书应用" name="1">
              <div class="guide-content">
                <ol>
                  <li>访问 <a href="https://open.feishu.cn/" target="_blank">飞书开放平台</a></li>
                  <li>点击 "创建应用" → "企业自建应用"</li>
                  <li>填写应用基本信息，应用名称建议使用 "库存管理系统"</li>
                  <li>创建完成后，在应用详情页找到 "凭证与基础信息"</li>
                  <li>复制 "App ID" 到配置表单中</li>
                </ol>
              </div>
            </el-collapse-item>

            <el-collapse-item title="2. 配置应用权限" name="2">
              <div class="guide-content">
                <ol>
                  <li>在应用详情页，点击 "权限管理"</li>
                  <li>搜索并添加以下权限：
                    <ul>
                      <li><code>bitable:app</code> - 查看、评论和管理多维表格</li>
                      <li><code>drive:drive</code> - 查看云文档</li>
                    </ul>
                  </li>
                  <li>保存权限配置</li>
                  <li>在 "版本管理与发布" 中创建版本并发布</li>
                </ol>
              </div>
            </el-collapse-item>

            <el-collapse-item title="3. 获取 App Secret" name="3">
              <div class="guide-content">
                <ol>
                  <li>在 "凭证与基础信息" 页面</li>
                  <li>找到 "App Secret" 字段</li>
                  <li>点击 "重置" 按钮获取新的 Secret</li>
                  <li>⚠️ 注意：Secret 只显示一次，请立即复制保存</li>
                  <li>将 Secret 填入配置表单</li>
                </ol>
              </div>
            </el-collapse-item>

            <el-collapse-item title="4. 获取 App Token" name="4">
              <div class="guide-content">
                <ol>
                  <li>打开您的飞书多维表格</li>
                  <li>复制浏览器地址栏中的 URL</li>
                  <li>URL 格式可能是：
                    <ul>
                      <li><code>https://your-domain.feishu.cn/base/bascxxxxxxx/...</code></li>
                      <li><code>https://your-domain.feishu.cn/base/Mxxxxxxxxx/...</code></li>
                    </ul>
                  </li>
                  <li>其中 <code>/base/</code> 后面的部分就是 App Token</li>
                  <li>例如您的 URL：<code>https://fcninuyua83t.feishu.cn/base/Mxfzb61JEaPSGWszT5rcF23anXU</code></li>
                  <li>App Token 就是：<code>Mxfzb61JEaPSGWszT5rcF23anXU</code></li>
                  <li>将 App Token 填入配置表单</li>
                </ol>
                <div class="tip-box">
                  <p>💡 技术方法：在浏览器开发者工具 Console 中执行：</p>
                  <code class="code-snippet">window.location.href.split('/')[5]</code>
                </div>
              </div>
            </el-collapse-item>

            <el-collapse-item title="5. 获取 Table ID" name="5">
              <div class="guide-content">
                <ol>
                  <li>在飞书多维表格中，点击您要使用的工作表</li>
                  <li>打开浏览器开发者工具 (F12)</li>
                  <li>切换到 Network 标签页</li>
                  <li>在表格中进行任意操作（如点击单元格）</li>
                  <li>在 Network 中查找包含 <code>table_id</code> 的 API 请求</li>
                  <li>复制 <code>table_id</code> 的值到配置表单</li>
                </ol>
                <div class="tip-box">
                  <p>🛠️ API 方法：使用以下接口获取表格列表：</p>
                  <code class="code-snippet">
                    GET https://open.feishu.cn/open-apis/bitable/v1/apps/{app_token}/tables
                  </code>
                </div>
              </div>
            </el-collapse-item>
          </el-collapse>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'

const router = useRouter()

// 表单引用
const formRef = ref(null)

// 响应式状态
const saving = ref(false)
const testing = ref(false)

// 表单数据
const formData = reactive({
  appId: '',
  appSecret: '',
  appToken: '',
  tableId: ''
})

// 表单验证规则
const formRules = reactive({
  appId: [
    { required: true, message: '请输入 App ID', trigger: 'blur' },
    { pattern: /^cli_/, message: 'App ID 应以 "cli_" 开头', trigger: 'blur' }
  ],
  appSecret: [
    { required: true, message: '请输入 App Secret', trigger: 'blur' },
    { min: 20, message: 'App Secret 长度不正确', trigger: 'blur' }
  ],
  appToken: [
    { required: true, message: '请输入 Base App Token', trigger: 'blur' },
    { pattern: /^basc|^M[a-zA-Z0-9]/, message: 'App Token 应以 "basc" 或 "M" 开头', trigger: 'blur' }
  ],
  tableId: [
    { required: true, message: '请输入 Table ID', trigger: 'blur' },
    { pattern: /^tbl/, message: 'Table ID 应以 "tbl" 开头', trigger: 'blur' }
  ]
})

// 计算配置是否完整
const configComplete = computed(() => {
  return formData.appId &&
         formData.appSecret &&
         formData.appToken &&
         formData.tableId &&
         formData.appId !== 'your_app_id_here' &&
         formData.appSecret !== 'your_app_secret_here' &&
         formData.appToken !== 'your_base_app_token_here' &&
         formData.tableId !== 'your_table_id_here'
})

// 组件挂载时加载配置
onMounted(() => {
  loadConfig()
})

/**
 * 保存配置到 localStorage
 */
function saveConfig() {
  formRef.value?.validate(async (valid) => {
    if (!valid) return

    saving.value = true

    try {
      // 保存到 localStorage
      localStorage.setItem('feishu_config', JSON.stringify(formData))

      // 提示保存成功
      ElMessage.success('配置已保存到本地存储')

      // 询问是否更新 .env.local 文件
      try {
        await ElMessageBox.confirm(
          '是否需要将配置信息输出到控制台，方便手动更新 .env.local 文件？',
          '配置同步',
          {
            confirmButtonText: '输出配置',
            cancelButtonText: '暂不需要',
            type: 'info'
          }
        )

        // 输出配置信息
        console.log('🔧 飞书配置信息（用于更新 .env.local）：')
        console.log(`VITE_APP_ID=${formData.appId}`)
        console.log(`VITE_APP_SECRET=${formData.appSecret}`)
        console.log(`VITE_APP_TOKEN=${formData.appToken}`)
        console.log(`VITE_TABLE_ID=${formData.tableId}`)
        console.log('\n请将以上配置复制到 .env.local 文件中，然后重启开发服务器')

        ElMessage.info('配置信息已输出到控制台，请查看浏览器开发者工具')

      } catch {
        // 用户取消，不输出
      }

    } catch (error) {
      console.error('保存配置失败:', error)
      ElMessage.error('保存配置失败: ' + error.message)
    } finally {
      saving.value = false
    }
  })
}

/**
 * 从 localStorage 加载配置
 */
function loadConfig() {
  try {
    const saved = localStorage.getItem('feishu_config')
    if (saved) {
      const config = JSON.parse(saved)
      Object.assign(formData, config)
      ElMessage.success('已加载本地保存的配置')
    } else {
      // 尝试从环境变量加载
      Object.assign(formData, {
        appId: import.meta.env.VITE_APP_ID || '',
        appSecret: import.meta.env.VITE_APP_SECRET || '',
        appToken: import.meta.env.VITE_APP_TOKEN || '',
        tableId: import.meta.env.VITE_TABLE_ID || ''
      })
    }
  } catch (error) {
    console.error('加载配置失败:', error)
    ElMessage.error('加载配置失败: ' + error.message)
  }
}

/**
 * 清除配置
 */
async function clearConfig() {
  try {
    await ElMessageBox.confirm(
      '确定要清除所有配置信息吗？此操作不可恢复。',
      '确认清除',
      {
        confirmButtonText: '确认清除',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    // 清除表单
    Object.assign(formData, {
      appId: '',
      appSecret: '',
      appToken: '',
      tableId: ''
    })

    // 清除本地存储
    localStorage.removeItem('feishu_config')

    ElMessage.success('配置已清除')

  } catch {
    // 用户取消
  }
}

/**
 * 测试配置
 */
function testConfig() {
  if (!configComplete.value) {
    ElMessage.warning('请先完成配置后再测试')
    return
  }

  // 跳转到测试页面
  router.push('/test')
}
</script>

<style scoped>
.config-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

.config-card {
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
  margin-bottom: 30px;
}

.config-form {
  margin: 20px 0;
}

.field-help {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
  line-height: 1.4;
}

.config-guide h3 {
  margin-bottom: 20px;
  color: #303133;
}

.guide-content ol {
  padding-left: 20px;
  line-height: 1.6;
}

.guide-content li {
  margin: 8px 0;
}

.guide-content ul {
  margin: 8px 0 8px 20px;
}

.guide-content ul li {
  margin: 4px 0;
}

.guide-content code {
  background: #f5f7fa;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: monospace;
  font-size: 13px;
  color: #e6a23c;
}

.tip-box {
  background: #f0f9ff;
  border-left: 4px solid #409eff;
  padding: 12px;
  border-radius: 4px;
  margin-top: 12px;
}

.tip-box p {
  margin: 0 0 8px 0;
  color: #606266;
}

.code-snippet {
  display: block;
  background: #282c34;
  color: #abb2bf;
  padding: 8px 12px;
  border-radius: 4px;
  font-family: monospace;
  font-size: 12px;
  line-height: 1.4;
  margin: 8px 0 0 0;
  word-break: break-all;
}

.guide-content a {
  color: #409eff;
  text-decoration: none;
}

.guide-content a:hover {
  text-decoration: underline;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .config-container {
    padding: 10px;
  }

  :deep(.el-form-item__label) {
    text-align: left !important;
  }

  :deep(.el-form-item__content) {
    margin-left: 0 !important;
  }
}
</style>