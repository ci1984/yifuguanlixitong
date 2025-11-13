<template>
  <div class="in-form-container">
    <el-card class="form-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <span class="title">商品入库</span>
          <el-tag type="info">新增库存</el-tag>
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
        <!-- 商品编码 -->
        <el-form-item label="商品编码" prop="商品编码">
          <el-input
            v-model="formData.商品编码"
            placeholder="请输入商品编码"
            clearable
            maxlength="50"
            show-word-limit
          />
        </el-form-item>

        <!-- 商品图片 -->
        <el-form-item label="商品图片" prop="商品图片">
          <el-upload
            ref="uploadRef"
            class="image-uploader"
            :show-file-list="false"
            :before-upload="beforeUpload"
            :http-request="handleImageUpload"
            accept="image/*"
            drag
          >
            <div v-if="imageUrl" class="upload-preview">
              <el-image
                :src="imageUrl"
                fit="contain"
                class="preview-image"
                :preview-src-list="[imageUrl]"
              />
              <div class="upload-mask">
                <el-icon class="upload-icon"><ZoomIn /></el-icon>
                <span>点击预览</span>
              </div>
            </div>
            <div v-else class="upload-placeholder">
              <el-icon class="upload-icon"><Plus /></el-icon>
              <div class="upload-text">
                <p>点击或拖拽文件到此处上传</p>
                <p class="upload-tip">支持 JPG/PNG 格式，文件大小不超过 2MB</p>
              </div>
            </div>
          </el-upload>
          <div v-if="uploadProgress > 0 && uploadProgress < 100" class="upload-progress">
            <el-progress :percentage="uploadProgress" :show-text="false" />
            <span class="progress-text">{{ uploadProgress }}%</span>
          </div>
        </el-form-item>

        <!-- 成本价格 -->
        <el-form-item label="成本价格" prop="成本价格">
          <el-input-number
            v-model="formData.成本价格"
            :precision="2"
            :min="0.01"
            :max="999999.99"
            placeholder="请输入成本价格"
            controls-position="right"
            class="full-width"
          />
          <span class="input-suffix">元</span>
        </el-form-item>

        <!-- 厂家 -->
        <el-form-item label="厂家" prop="厂家">
          <el-input
            v-model="formData.厂家"
            placeholder="请输入厂家名称（可选）"
            clearable
            maxlength="100"
            show-word-limit
          />
        </el-form-item>

        <!-- 衣服类型 -->
        <el-form-item label="衣服类型" prop="衣服类型">
          <el-select
            v-model="formData.衣服类型"
            placeholder="请选择衣服类型"
            clearable
            class="full-width"
          >
            <el-option
              v-for="type in clothingTypes"
              :key="type.value"
              :label="type.label"
              :value="type.value"
            />
          </el-select>
        </el-form-item>

        <!-- 尺码 -->
        <el-form-item label="尺码" prop="尺码">
          <el-input
            v-model="formData.尺码"
            placeholder="请输入尺码（上衣可选填，鞋子下衣建议填写），多个尺码用空格隔开"
            clearable
            maxlength="50"
            show-word-limit
            @input="calculateQuantity"
          />
          <div class="field-help">
            多个尺码用空格隔开，系统将自动计算入库数量；上衣类商品可不填
          </div>
        </el-form-item>

        <!-- 入库量 -->
        <el-form-item label="入库量" prop="入库量">
          <el-input-number
            v-model="formData.入库量"
            :min="1"
            :max="99999"
            placeholder="请输入入库量"
            controls-position="right"
            class="full-width"
            :disabled="sizeCount > 0"
          />
          <span class="input-suffix">件</span>
          <div class="field-help" v-if="sizeCount > 0">
            基于输入的 {{ sizeCount }} 个尺码自动计算
          </div>
          <div class="field-help" v-else>
            上衣类商品可直接输入数量，或填写尺码自动计算
          </div>
        </el-form-item>

        <!-- 入库日期 -->
        <el-form-item label="入库日期" prop="入库日期">
          <el-date-picker
            v-model="formData.入库日期"
            type="datetime"
            placeholder="选择入库日期时间"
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
          >
            {{ submitting ? '提交中...' : '确认入库' }}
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
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, ZoomIn } from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import { addRecordWithImage } from '../api/feishu.js'
import { compressImage, formatFileSize } from '../utils/compress.js'

// 表单引用
const formRef = ref(null)
const uploadRef = ref(null)

// 表单数据
const formData = reactive({
  商品编码: '',
  商品图片: null, // 存储文件对象，等待提交时上传
  成本价格: null,
  厂家: '',
  衣服类型: '',
  尺码: '',
  入库量: 1,
  入库日期: dayjs().format('YYYY-MM-DD HH:mm:ss')
})

// 计算尺码数量
const sizeCount = computed(() => {
  if (!formData.尺码 || !formData.尺码.trim()) {
    return 0
  }
  // 按空格分割尺码，过滤空字符串
  const sizes = formData.尺码.trim().split(/\s+/).filter(size => size.length > 0)
  return sizes.length
})

// 衣服类型选项
const clothingTypes = [
  { label: '上衣', value: '上衣' },
  { label: '下衣', value: '下衣' },
  { label: '鞋子', value: '鞋子' }
]

// 图片相关状态
const imageUrl = ref('')
const uploadProgress = ref(0)
const uploadingImage = ref(false)

// 提交状态
const submitting = ref(false)

// 表单验证规则
const formRules = reactive({
  商品编码: [
    { required: true, message: '请输入商品编码', trigger: 'blur' },
    { min: 1, max: 50, message: '商品编码长度应在 1-50 字符之间', trigger: 'blur' }
  ],
  成本价格: [
    { required: true, message: '请输入成本价格', trigger: 'blur' },
    { type: 'number', min: 0.01, message: '成本价格必须大于 0', trigger: 'blur' }
  ],
  衣服类型: [
    { required: true, message: '请选择衣服类型', trigger: 'change' }
  ],
  尺码: [
    { max: 50, message: '尺码长度不能超过 50 字符', trigger: 'blur' }
  ],
  入库日期: [
    { required: true, message: '请选择入库日期', trigger: 'change' }
  ]
})

// 组件挂载时设置默认值
onMounted(() => {
  formData.入库日期 = dayjs().format('YYYY-MM-DD HH:mm:ss')
})

/**
 * 计算入库量（基于尺码数量）
 */
function calculateQuantity() {
  // 只有当输入了尺码时才自动计算入库量
  if (sizeCount.value > 0) {
    formData.入库量 = sizeCount.value
  }
  // 如果没有尺码，保持用户手动输入的值不变
}

/**
 * 上传前校验
 */
function beforeUpload(file) {
  // 检查文件类型
  if (!file.type.startsWith('image/')) {
    ElMessage.error('只能上传图片文件')
    return false
  }

  // 检查文件大小（原始大小限制 10MB）
  if (file.size > 10 * 1024 * 1024) {
    ElMessage.error('文件大小不能超过 10MB')
    return false
  }

  return true
}

/**
 * 处理图片上传
 */
async function handleImageUpload(options) {
  const file = options.file
  uploadingImage.value = true
  uploadProgress.value = 0

  try {
    ElMessage.info('开始压缩图片...')

    // 压缩图片
    const compressedFile = await compressImage(file, {
      maxSize: 2 * 1024 * 1024, // 2MB
      maxWidth: 1920,
      maxHeight: 1080,
      quality: 0.8
    })

    const originalSize = formatFileSize(file.size)
    const compressedSize = formatFileSize(compressedFile.size)

    console.log(`图片压缩完成：${originalSize} -> ${compressedSize}`)
    ElMessage.success(`图片压缩完成：${originalSize} -> ${compressedSize}`)

    // 创建预览
    imageUrl.value = URL.createObjectURL(compressedFile)

    // 上传进度模拟
    const progressInterval = setInterval(() => {
      uploadProgress.value = Math.min(uploadProgress.value + 10, 90)
    }, 100)

    // 注意：现在图片会在提交时上传，这里只保存文件
    clearInterval(progressInterval)
    uploadProgress.value = 100

    // 保存压缩后的文件，等待提交时一起上传
    formData.商品图片 = compressedFile

    // 2秒后隐藏进度条
    setTimeout(() => {
      uploadProgress.value = 0
      uploadingImage.value = false
    }, 2000)

  } catch (error) {
    console.error('图片上传处理失败:', error)

    // 重置状态
    imageUrl.value = ''
    formData.商品图片 = null
    uploadProgress.value = 0
    uploadingImage.value = false
  }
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

    submitting.value = true

    // 确认提交
    await ElMessageBox.confirm(
      '确认要提交入库信息吗？',
      '确认提交',
      {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: 'info'
      }
    )

    // 准备提交数据
    const recordData = {
      '商品编码': formData.商品编码,
      '成本价格': formData.成本价格,
      '衣服类型': formData.衣服类型,
      '入库量': formData.入库量, // 使用表单中的入库量
      '入库日期': formData.入库日期
    }

    // 添加可选字段（不包含图片，图片会在新函数中处理）
    if (formData.厂家) {
      recordData['厂家'] = formData.厂家
    }
    if (formData.尺码) {
      recordData['尺码'] = formData.尺码
    }

    // 使用新的两步操作：创建记录 + 上传图片
    await addRecordWithImage(recordData, formData.商品图片 || null)

    ElMessage.success('商品入库成功！')

    // 重置表单
    handleReset()

  } catch (error) {
    if (error !== 'cancel') {
      console.error('提交失败:', error)
      ElMessage.error('提交失败: ' + error.message)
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

  // 重置图片相关
  imageUrl.value = ''
  formData.商品图片 = null
  uploadProgress.value = 0
  uploadingImage.value = false

  // 重置默认值
  formData.入库日期 = dayjs().format('YYYY-MM-DD HH:mm:ss')
  formData.入库量 = 1
  formData.尺码 = ''

  // 重置上传组件
  uploadRef.value?.clearFiles()
}
</script>

<style scoped>
.in-form-container {
  max-width: 800px;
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

/* 图片上传器样式 */
.image-uploader {
  width: 100%;
}

:deep(.el-upload-dragger) {
  width: 100%;
  height: 200px;
  border: 2px dashed #d9d9d9;
  border-radius: 6px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: border-color 0.3s;
}

:deep(.el-upload-dragger:hover) {
  border-color: #409eff;
}

.upload-preview {
  width: 100%;
  height: 100%;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.preview-image {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.upload-mask {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: white;
  opacity: 0;
  transition: opacity 0.3s;
}

.upload-preview:hover .upload-mask {
  opacity: 1;
}

.upload-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #909399;
}

.upload-icon {
  font-size: 28px;
  margin-bottom: 8px;
}

.upload-text {
  text-align: center;
}

.upload-text p {
  margin: 4px 0;
}

.upload-tip {
  font-size: 12px;
  color: #c0c4cc;
}

.upload-progress {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.progress-text {
  font-size: 12px;
  color: #909399;
  min-width: 40px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .in-form-container {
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