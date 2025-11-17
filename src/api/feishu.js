import axios from 'axios'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'

// 飞书 API 配置
const APP_ID = import.meta.env.VITE_APP_ID
const APP_SECRET = import.meta.env.VITE_APP_SECRET
const APP_TOKEN = import.meta.env.VITE_APP_TOKEN
const TABLE_ID = import.meta.env.VITE_TABLE_ID

// API 基础 URL
const API_BASE_URL = '/api-feishu/open-apis'

// token 缓存相关
let accessToken = null
let tokenExpireTime = 0

/**
 * 获取 tenant_access_token
 * 自动刷新机制，过期前重新获取
 */
async function getAccessToken() {
  const now = Date.now()

  // 如果 token 未过期，直接返回
  if (accessToken && now < tokenExpireTime) {
    return accessToken
  }

  try {
    const response = await axios.post(`${API_BASE_URL}/auth/v3/tenant_access_token/internal`, {
      app_id: APP_ID,
      app_secret: APP_SECRET
    })

    if (response.data.code === 0) {
      accessToken = response.data.tenant_access_token
      // 提前 5 分钟刷新
      tokenExpireTime = now + (response.data.expire - 300) * 1000
      return accessToken
    } else {
      throw new Error(`获取 token 失败: ${response.data.msg}`)
    }
  } catch (error) {
    console.error('获取飞书 token 失败:', error)
    ElMessage.error('获取飞书访问令牌失败')
    throw error
  }
}

/**
 * 创建带认证的 axios 实例
 */
async function createAuthInstance() {
  const token = await getAccessToken()
  return axios.create({
    baseURL: API_BASE_URL,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  })
}

/**
 * 上传附件到飞书云盘（通过后端代理服务器）
 * 调用我们自己的后端服务器，由后端代理上传到飞书
 * @param {File} file 要上传的文件
 * @param {string} recordId 记录ID
 * @param {string} fieldName 字段名称（可选）
 * @returns {Promise<string|null>} file_token 或 null（上传失败时）
 */
export async function uploadFile(file, recordId, fieldName = '商品图片') {
  try {
    console.log('开始通过后端代理上传图片到飞书:', {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      recordId: recordId ? recordId.substring(0, 20) + '...' : '无记录ID',
      fieldName
    })

    // 构建FormData发送到后端
    const formData = new FormData()
    formData.append('image', file, file.name)
    formData.append('recordId', recordId)
    formData.append('fieldName', fieldName)

    console.log('发送到后端代理服务器:', 'http://localhost:3000/api/upload-to-feishu')

    const response = await axios.post(
      'http://localhost:3000/api/upload-to-feishu',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        timeout: 60000 // 60秒超时
      }
    )

    console.log('后端代理响应:', response.data)

    if (response.data.success) {
      console.log('✅ 图片上传成功！file_token:', response.data.file_token)
      ElMessage.success('图片上传成功')
      return response.data.file_token
    } else {
      console.error('❌ 后端代理返回失败:', response.data)
      ElMessage.error('图片上传失败')
      return null
    }

  } catch (error) {
    console.error('❌ 通过后端代理上传图片失败:', error)

    // 详细的错误分析
    let errorMessage = '图片上传失败'
    if (error.response) {
      const status = error.response.status
      const data = error.response.data

      console.error('错误详情:', { status, data })

      switch (status) {
        case 400:
          errorMessage = '请求参数错误'
          break
        case 500:
          errorMessage = '服务器内部错误'
          break
        case 0:
          errorMessage = '无法连接到后端服务器'
          break
      }

      if (data?.details) {
        errorMessage += `: ${data.details}`
      }
    } else if (error.code === 'ECONNREFUSED') {
      errorMessage = '后端服务器未启动，请先启动代理服务器'
    } else if (error.code === 'ECONNABORTED') {
      errorMessage = '上传超时，请重试'
    }

    ElMessage.error(`${errorMessage}`)
    return null
  }
}

/**
 * 创建记录并上传图片（两步操作）
 * @param {Object} record 记录数据
 * @param {File} imageFile 图片文件（可选）
 * @returns {Promise} 操作结果
 */
export async function addRecordWithImage(record, imageFile = null) {
  try {
    // 第一步：创建记录（不包含图片）
    const recordData = { ...record }
    delete recordData['商品图片'] // 先不包含图片字段

    // 处理日期格式 - 转换为飞书API所需的Unix时间戳
    if (recordData['入库日期']) {
      recordData['入库日期'] = formatDateForFeishu(recordData['入库日期'])
    }

    const response = await axios.post(`${API_BASE_URL}/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records`, {
      fields: recordData
    }, {
      headers: {
        'Authorization': `Bearer ${await getAccessToken()}`,
        'Content-Type': 'application/json'
      }
    })

    if (response.data.code !== 0) {
      throw new Error(`创建记录失败: ${response.data.msg}`)
    }

    const newRecord = response.data.data.record

    console.log('创建记录成功，返回的记录结构:', newRecord)

    // 第二步：如果有图片，上传并更新记录
    if (imageFile) {
      try {
        console.log('开始上传图片，记录ID:', newRecord.record_id)

        // 直接通过后端代理上传图片，后端会自动更新记录
        const fileToken = await uploadFile(imageFile, newRecord.record_id, '商品图片')

        if (fileToken) {
          // 更新本地记录数据
          newRecord.fields['商品图片'] = [{ file_token: fileToken }]
          ElMessage.success('图片上传成功')
        }

      } catch (uploadError) {
        console.warn('图片上传失败，但记录已创建:', uploadError)
        ElMessage.warning('商品信息已保存，图片上传失败: ' + uploadError.message)
      }
    }

    ElMessage.success('入库成功')
    return { data: { record: newRecord } }

  } catch (error) {
    console.error('创建记录失败:', error)
    ElMessage.error('入库失败')
    throw error
  }
}

/**
 * 新增记录到多维表格
 * @param {Object} record 记录数据
 * @returns {Promise} 操作结果
 */
export async function addRecord(record) {
  try {
    const api = await createAuthInstance()

    // 处理日期格式 - 转换为飞书API所需的Unix时间戳
    const processedRecord = { ...record }

    if (processedRecord['入库日期']) {
      processedRecord['入库日期'] = formatDateForFeishu(processedRecord['入库日期'])
    }

    // 排除飞书表格的自动计算字段和自动字段
    // 这些字段不应该通过 API 手动设置
    const autoFields = [
      '库存量',        // 公式字段：入库量-出库量
      '库存金额',      // 公式字段：库存量×成本价格
      '库存总金额',    // 汇总字段
      '毛利润',        // 公式字段
      '出库时间',      // 自动时间字段
      '入库关联',      // 关联字段
      '索引列',        // 自动生成字段
      '提醒'           // 自动字段
    ]

    autoFields.forEach(field => {
      if (processedRecord.hasOwnProperty(field)) {
        delete processedRecord[field]
      }
    })

    const response = await api.post(`/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records`, {
      fields: processedRecord
    })

    if (response.data.code === 0) {
      ElMessage.success('入库成功')
      return response.data.data
    } else {
      throw new Error(`添加记录失败: ${response.data.msg}`)
    }
  } catch (error) {
    console.error('添加记录失败:', error)
    ElMessage.error('入库失败')
    throw error
  }
}

/**
 * 查询记录
 * @param {Object} options 查询选项
 * @returns {Promise} 查询结果
 */
export async function queryRecords(options = {}) {
  try {
    const api = await createAuthInstance()

    const params = {
      page_size: options.pageSize || 100,
      page_token: options.pageToken || ''
    }

    // 添加排序
    if (options.sort) {
      params.sort = options.sort
    }

    // 添加筛选条件
    if (options.filter) {
      params.filter = options.filter
    }

    const response = await api.get(`/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records`, {
      params
    })

    if (response.data.code === 0) {
      return response.data.data
    } else {
      throw new Error(`查询记录失败: ${response.data.msg}`)
    }
  } catch (error) {
    console.error('查询记录失败:', error)
    ElMessage.error('查询失败')
    throw error
  }
}

/**
 * 更新记录
 * @param {string} recordId 记录 ID
 * @param {Object} fields 更新字段
 * @returns {Promise} 更新结果
 */
export async function updateRecord(recordId, fields) {
  try {
    const api = await createAuthInstance()

    // 处理日期格式 - 转换为飞书API所需的Unix时间戳
    const processedFields = { ...fields }
    if (processedFields['出库时间']) {
      processedFields['出库时间'] = formatDateForFeishu(processedFields['出库时间'])
    }
    if (processedFields['入库日期']) {
      processedFields['入库日期'] = formatDateForFeishu(processedFields['入库日期'])
    }

    const response = await api.put(`/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records/${recordId}`, {
      fields: processedFields
    })

    if (response.data.code === 0) {
      ElMessage.success('更新成功')
      return response.data.data
    } else {
      throw new Error(`更新记录失败: ${response.data.msg}`)
    }
  } catch (error) {
    console.error('更新记录失败:', error)
    ElMessage.error('更新失败')
    throw error
  }
}

/**
 * 删除记录
 * @param {string} recordId 记录 ID
 * @returns {Promise} 删除结果
 */
export async function deleteRecord(recordId) {
  try {
    const api = await createAuthInstance()

    const response = await api.delete(`/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records/${recordId}`)

    if (response.data.code === 0) {
      ElMessage.success('删除成功')
      return response.data.data
    } else {
      throw new Error(`删除记录失败: ${response.data.msg}`)
    }
  } catch (error) {
    console.error('删除记录失败:', error)
    ElMessage.error('删除失败')
    throw error
  }
}

/**
 * 处理日期字段格式，确保符合飞书API要求
 * @param {any} dateValue 日期值
 * @returns {string} 格式化后的日期字符串 YYYY-MM-DD HH:mm:ss
 */
function formatDateTime(dateValue) {
  if (!dateValue) {
    return null
  }

  try {
    if (typeof dateValue === 'string') {
      // 确保日期格式为 YYYY-MM-DD HH:mm:ss（包含秒数）
      let dateStr = dateValue
      if (dateStr.length === 16) { // YYYY-MM-DD HH:mm 格式
        dateStr += ':00'
      } else if (dateStr.length === 10) { // YYYY-MM-DD 格式，添加时间
        dateStr += ' 00:00:00'
      }
      return dayjs(dateStr).format('YYYY-MM-DD HH:mm:ss')
    } else if (typeof dateValue === 'number') {
      // 时间戳
      return dayjs(dateValue).format('YYYY-MM-DD HH:mm:ss')
    } else if (typeof dateValue === 'object' && dateValue instanceof Date) {
      // Date 对象
      return dayjs(dateValue).format('YYYY-MM-DD HH:mm:ss')
    } else {
      // 其他格式，尝试用dayjs转换
      return dayjs(dateValue).format('YYYY-MM-DD HH:mm:ss')
    }
  } catch (error) {
    console.warn('日期格式转换失败:', error, dateValue)
    return dayjs().format('YYYY-MM-DD HH:mm:ss') // 返回当前时间作为后备
  }
}

/**
 * 获取多维表格中指定字段的单元格token
 * @param {string} recordId 记录ID
 * @param {string} fieldName 字段名称
 * @returns {Promise<string>} 单元格token
 */
async function getCellToken(recordId, fieldName) {
  try {
    const api = await createAuthInstance()

    // 先尝试获取记录详情
    const recordResponse = await api.get(`/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records/${recordId}`)

    if (recordResponse.data.code === 0) {
      const record = recordResponse.data.data.record

      console.log('记录详情:', {
        record_id: record.record_id,
        _node_token: record._node_token,
        fields_keys: Object.keys(record.fields || {})
      })

      // 尝试多种可能的token来源
      const possibleTokens = [
        record._node_token, // 记录级别的node token
        record.record_id,   // 记录ID作为token
        `cell_${recordId}_${fieldName}`, // 构造的单元格token
      ]

      // 检查fields中是否有隐藏的token信息
      if (record.fields) {
        Object.keys(record.fields).forEach(key => {
          if (key.includes('token') || key.includes('node')) {
            const fieldValue = record.fields[key]
            if (typeof fieldValue === 'string' && fieldValue.length > 10) {
              possibleTokens.push(fieldValue)
            }
          }
        })
      }

      for (const token of possibleTokens) {
        if (token && typeof token === 'string' && token.length > 5) {
          console.log(`使用token: ${token.substring(0, 20)}...`)
          return token
        }
      }

      console.warn('未找到有效的token，可能的tokens:', possibleTokens)
      // 如果找不到token，返回记录ID作为后备
      return recordId
    } else {
      console.error('获取记录详情失败:', recordResponse.data.msg)
      return recordId // 后备方案
    }
  } catch (error) {
    console.error('获取单元格token失败:', error)
    return recordId // 后备方案
  }
}

/**
 * 将日期格式转换为飞书API所需的Unix时间戳（毫秒）
 * 飞书多维表格的日期时间字段需要数字类型的时间戳，不是字符串
 * @param {any} dateValue 日期值
 * @returns {number} Unix时间戳（毫秒）
 */
function formatDateForFeishu(dateValue) {
  if (!dateValue) {
    return null
  }

  try {
    if (typeof dateValue === 'string') {
      // 处理各种字符串格式
      let dateStr = dateValue
      if (dateStr.length === 16) { // YYYY-MM-DD HH:mm 格式
        dateStr += ':00'
      } else if (dateStr.length === 10) { // YYYY-MM-DD 格式，添加时间
        dateStr += ' 00:00:00'
      }
      return dayjs(dateStr).valueOf() // 返回毫秒时间戳
    } else if (typeof dateValue === 'number') {
      // 如果是秒级时间戳，转换为毫秒
      return dateValue < 10000000000 ? dateValue * 1000 : dateValue
    } else if (typeof dateValue === 'object' && dateValue instanceof Date) {
      // Date 对象
      return dateValue.getTime()
    } else {
      // 其他格式，尝试用dayjs转换
      return dayjs(dateValue).valueOf()
    }
  } catch (error) {
    console.warn('飞书日期格式转换失败:', error, dateValue)
    return Date.now() // 返回当前时间戳作为后备
  }
}

// 导出默认配置
export default {
  getAccessToken,
  uploadFile,
  addRecord,
  addRecordWithImage,
  queryRecords,
  updateRecord,
  deleteRecord
}