<template>
  <div class="out-form-container">
    <el-card class="form-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <span class="title">商品出库</span>
          <el-tag type="warning">库存管理</el-tag>
        </div>
      </template>

      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="120px"
        label-position="right"
        @submit.prevent="handleSubmit"
      >
        <!-- 选择库存商品 -->
        <el-form-item label="选择商品" prop="selectedRecord">
          <el-select
            v-model="formData.selectedRecord"
            placeholder="请选择要出库的商品"
            filterable
            :loading="loading"
            class="full-width"
            @change="handleSelectChange"
          >
            <el-option
              v-for="item in inventoryOptions"
              :key="item.record_id"
              :label="getFieldValue(item.fields['索引列'])"
              :value="item.record_id"
            >
              <div class="select-option">
                <div class="option-image">
                  <el-image
                    v-if="item.fields['商品图片'] && item.fields['商品图片'][0]"
                    :src="getImageUrl(item.fields['商品图片'][0].file_token)"
                    fit="cover"
                    class="option-img"
                  />
                  <div v-else class="option-placeholder">
                    <el-icon><Picture /></el-icon>
                  </div>
                </div>
                <div class="option-text">
                  <div class="option-title">{{ getFieldValue(item.fields['索引列']) }}</div>
                  <div class="option-subtitle">库存: {{ getFieldValue(item.fields['库存量']) }}件</div>
                </div>
              </div>
            </el-option>
          </el-select>
        </el-form-item>

        <!-- 只读信息展示 -->
        <el-form-item label="商品编码">
          <el-input
            :model-value="getFieldValue(selectedRecordData?.fields['商品编码'], '')"
            readonly
            class="readonly-input"
          />
        </el-form-item>

        <el-form-item label="厂家">
          <el-input
            :model-value="getFieldValue(selectedRecordData?.fields['厂家'], '')"
            readonly
            class="readonly-input"
          />
        </el-form-item>

        <el-form-item label="衣服类型">
          <el-input
            :model-value="getFieldValue(selectedRecordData?.fields['衣服类型'], '')"
            readonly
            class="readonly-input"
          />
        </el-form-item>

        <el-form-item label="成本价格">
          <el-input
            :model-value="Number(getFieldValue(selectedRecordData?.fields['成本价格'], 0)).toFixed(2)"
            readonly
            class="readonly-input"
          />
          <span class="input-suffix">元</span>
        </el-form-item>

        <el-form-item label="当前库存">
          <el-input
            :model-value="getFieldValue(selectedRecordData?.fields['库存量'], 0)"
            readonly
            class="readonly-input"
          />
          <span class="input-suffix">件</span>
        </el-form-item>

        <!-- 可编辑字段 -->
        <el-form-item label="尺码" prop="尺码">
          <el-input
            v-model="formData.尺码"
            placeholder="请输入尺码（可选）"
            clearable
            maxlength="50"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="出库量" prop="出库量">
          <el-input-number
            v-model="formData.出库量"
            :min="1"
            :max="maxOutboundQuantity > 0 ? maxOutboundQuantity : 99999"
            placeholder="请输入出库量"
            controls-position="right"
            class="full-width"
            :disabled="maxOutboundQuantity === 0"
          />
          <span class="input-suffix">件</span>
          <div class="field-help" v-if="maxOutboundQuantity === 0">
            <span class="error-text">请先选择要出库的商品</span>
          </div>
          <div class="field-help" v-else-if="formData.出库量 > maxOutboundQuantity">
            <span class="error-text">出库量不能超过库存量 {{ getFieldValue(selectedRecordData?.fields['库存量'], 0) }} 件</span>
          </div>
        </el-form-item>

        <el-form-item label="出库价格" prop="出库价格">
          <el-input-number
            v-model="formData.出库价格"
            :precision="2"
            :min="0.01"
            :max="999999.99"
            placeholder="请输入出库价格"
            controls-position="right"
            class="full-width"
          />
          <span class="input-suffix">元</span>
        </el-form-item>

        <el-form-item label="出库类型" prop="出库类型">
          <el-select
            v-model="formData.出库类型"
            placeholder="请选择出库类型"
            class="full-width"
          >
            <el-option label="销售" value="销售" />
            <el-option label="退换" value="退换" />
          </el-select>
        </el-form-item>

        <el-form-item label="出库时间" prop="出库时间">
          <el-date-picker
            v-model="formData.出库时间"
            type="datetime"
            placeholder="选择出库日期时间"
            format="YYYY-MM-DD HH:mm"
            value-format="YYYY-MM-DD HH:mm:ss"
            class="full-width"
          />
        </el-form-item>

        <!-- 提交按钮 -->
        <el-form-item>
          <el-button
            type="primary"
            :loading="submitting"
            @click="handleSubmit"
            size="large"
            :disabled="!canSubmit"
          >
            {{ submitting ? '提交中...' : '确认出库' }}
          </el-button>
          <el-button
            @click="handleReset"
            size="large"
          >
            重置表单
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Picture } from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import { queryRecords, updateRecord } from '../api/feishu.js'

// 表单引用
const formRef = ref(null)

// 响应式状态
const loading = ref(false)
const submitting = ref(false)
const inventoryOptions = ref([])
const selectedRecordData = ref(null)

// 表单数据
const formData = reactive({
  selectedRecord: '', // 选中的记录ID
  尺码: '',
  出库量: 1,
  出库价格: null,
  出库类型: '',
  出库时间: dayjs().format('YYYY-MM-DD HH:mm:ss')
})

// 表单验证规则
const formRules = reactive({
  selectedRecord: [
    { required: true, message: '请选择要出库的商品', trigger: 'change' }
  ],
  出库量: [
    { required: true, message: '请输入出库量', trigger: 'blur' },
    { type: 'number', min: 1, message: '出库量必须大于 0', trigger: 'blur' }
  ],
  出库价格: [
    { required: true, message: '请输入出库价格', trigger: 'blur' },
    { type: 'number', min: 0.01, message: '出库价格必须大于 0', trigger: 'blur' }
  ],
  出库类型: [
    { required: true, message: '请选择出库类型', trigger: 'change' }
  ],
  出库时间: [
    { required: true, message: '请选择出库时间', trigger: 'change' }
  ]
})

// 计算最大出库量
const maxOutboundQuantity = computed(() => {
  const stock = selectedRecordData.value?.fields['库存量']
  return stock ? Number(getFieldValue(stock, 0)) : 0
})

/**
 * 获取字段值，处理不同格式的字段值
 */
function getFieldValue(fieldValue, defaultValue = '') {
  if (fieldValue === null || fieldValue === undefined) {
    return defaultValue
  }

  // 如果是字符串，直接返回
  if (typeof fieldValue === 'string') {
    return fieldValue
  }

  // 如果是数字，直接返回
  if (typeof fieldValue === 'number') {
    return fieldValue
  }

  // 如果是对象且有 text 属性（富文本格式）
  if (typeof fieldValue === 'object' && fieldValue !== null) {
    if (Array.isArray(fieldValue)) {
      // 如果是数组，取第一个非空值
      const nonNullValue = fieldValue.find(item => item !== null)
      if (nonNullValue && typeof nonNullValue === 'object' && nonNullValue.text) {
        return nonNullValue.text
      }
      return nonNullValue || defaultValue
    } else if (fieldValue.text) {
      // 如果是对象且有 text 属性
      return fieldValue.text
    }
  }

  return defaultValue
}

// 计算是否可以提交
const canSubmit = computed(() => {
  return formData.selectedRecord &&
         formData.出库量 > 0 &&
         formData.出库价格 > 0 &&
         formData.出库类型 &&
         formData.出库时间 &&
         formData.出库量 <= maxOutboundQuantity.value
})

// 组件挂载时加载库存数据
onMounted(() => {
  loadInventory()
})

/**
 * 加载库存数据（库存量 > 0）
 */
async function loadInventory() {
  loading.value = true
  try {
    console.log('开始加载库存数据...')
    const response = await queryRecords({
      sort: [{
        field_name: '入库时间',
        desc: true
      }]
    })

    console.log('获取到API响应:', response)

    if (response && response.items) {
      console.log('找到记录数量:', response.items.length)

      // 过滤出库存量 > 0 的记录
      const stockItems = response.items.filter(record => {
        const stock = getFieldValue(record.fields['库存量'], 0)
        return stock && Number(stock) > 0
      })

      console.log('有库存的商品数量:', stockItems.length)
      console.log('第一条记录结构:', stockItems[0])
      console.log('第一条记录的fields:', JSON.stringify(stockItems[0].fields, null, 2))

      inventoryOptions.value = stockItems

      ElMessage.success(`加载到 ${stockItems.length} 条有库存的商品`)
    } else {
      console.log('API响应格式不正确:', response)
      ElMessage.warning('未找到任何商品记录，请先进行入库操作')
    }
  } catch (error) {
    console.error('加载库存数据失败:', error)
    ElMessage.error('加载库存数据失败: ' + error.message)
  } finally {
    loading.value = false
  }
}

/**
 * 搜索库存商品
 */
async function searchInventory(query) {
  if (!query) {
    await loadInventory()
    return
  }

  loading.value = true
  try {
    const response = await queryRecords({
      filter: {
        conditions: [
          {
            field_name: '库存量',
            operator: 'isNotEmpty',
            value: []
          },
          {
            field_name: '索引列',
            operator: 'contains',
            value: [query]
          }
        ],
        conjunction: 'AND'
      },
      sort: [{
        field_name: '入库时间',
        desc: true
      }]
    })

    if (response && response.items) {
      inventoryOptions.value = response.items.filter(record => {
        const stock = getFieldValue(record.fields['库存量'], 0)
        return stock && Number(stock) > 0
      })
    } else {
      console.log('搜索API响应:', response)
    }
  } catch (error) {
    console.error('搜索失败:', error)
    ElMessage.error('搜索失败: ' + error.message)
  } finally {
    loading.value = false
  }
}

/**
 * 处理商品选择
 */
function handleSelectChange(recordId) {
  if (!recordId) {
    selectedRecordData.value = null
    return
  }

  const record = inventoryOptions.value.find(item => item.record_id === recordId)
  if (record) {
    selectedRecordData.value = record
    // 重置出库量为1，但不超过库存量
    formData.出库量 = Math.min(1, maxOutboundQuantity.value)
  }
}

/**
 * 获取图片URL
 */
function getImageUrl(fileToken) {
  // 这里需要根据飞书的图片URL规则来构建
  return `/api-feishu/open-apis/drive/v1/medias/${fileToken}/download`
}

/**
 * 提交表单
 */
async function handleSubmit() {
  if (submitting.value) return

  try {
    // 表单验证
    const valid = await formRef.value.validate()
    if (!valid) return

    // 检查出库量
    if (formData.出库量 > maxOutboundQuantity.value) {
      ElMessage.error(`出库量不能超过库存量 ${maxOutboundQuantity.value} 件`)
      return
    }

    submitting.value = true

    // 确认提交
    await ElMessageBox.confirm(
      `确认要出库 ${formData.出库量} 件商品吗？`,
      '确认出库',
      {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    // 准备更新数据
    const updateData = {
      '尺码': formData.尺码,
      '出库量': formData.出库量,
      '出库价格': formData.出库价格,
      '出库时间': formData.出库时间,
      '出库类型': formData.出库类型
    }

    // 更新记录
    await updateRecord(formData.selectedRecord, updateData)

    ElMessage.success('商品出库成功！')

    // 重置表单
    handleReset()

  } catch (error) {
    if (error !== 'cancel') {
      console.error('出库失败:', error)
      ElMessage.error('出库失败: ' + error.message)
    }
  } finally {
    submitting.value = false
  }
}

/**
 * 重置表单
 */
function handleReset() {
  formRef.value?.resetFields()

  // 重置数据
  selectedRecordData.value = null
  inventoryOptions.value = []

  // 重新设置默认值
  formData.出库时间 = dayjs().format('YYYY-MM-DD HH:mm:ss')
  formData.出库量 = 1

  // 重新加载库存数据
  loadInventory()
}
</script>

<style scoped>
.out-form-container {
  max-width: 600px;
  margin: 0 auto;
  padding: 20px;
}

.form-card {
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

.full-width {
  width: 100%;
}

.input-suffix {
  margin-left: 8px;
  color: #909399;
  font-size: 14px;
}

.field-help {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
  line-height: 1.4;
}

.error-text {
  color: #f56c6c;
}

/* 只读输入框样式 */
.readonly-input {
  background-color: #f5f7fa;
}

:deep(.readonly-input .el-input__inner) {
  background-color: #f5f7fa;
  cursor: default;
}

:deep(.readonly-input .el-input-number .el-input__inner) {
  background-color: #f5f7fa;
  cursor: default;
}

/* 下拉选项样式 */
.select-option {
  display: flex;
  align-items: center;
  padding: 8px 0;
}

.option-image {
  margin-right: 12px;
  flex-shrink: 0;
}

.option-img {
  width: 40px;
  height: 40px;
  border-radius: 4px;
  object-fit: cover;
}

.option-placeholder {
  width: 40px;
  height: 40px;
  border: 1px dashed #dcdfe6;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #c0c4cc;
  background-color: #f5f7fa;
}

.option-text {
  flex: 1;
  min-width: 0;
}

.option-title {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.option-subtitle {
  font-size: 12px;
  color: #909399;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .out-form-container {
    padding: 10px;
  }

  :deep(.el-form-item__label) {
    text-align: left !important;
  }

  :deep(.el-input-number) {
    width: 100%;
  }
}
</style>