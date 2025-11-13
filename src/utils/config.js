/**
 * 配置管理工具
 * 处理本地存储和环境变量的读取和同步
 */

const CONFIG_KEY = 'feishu_config'

/**
 * 配置字段定义
 */
export const CONFIG_FIELDS = {
  appId: {
    key: 'VITE_APP_ID',
    label: 'App ID',
    placeholder: 'cli_xxxxxxxxxxxxxxxx',
    pattern: /^cli_/
  },
  appSecret: {
    key: 'VITE_APP_SECRET',
    label: 'App Secret',
    placeholder: 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    minLength: 20
  },
  appToken: {
    key: 'VITE_APP_TOKEN',
    label: 'Base App Token',
    placeholder: 'bascxxxxxxxxxxxxxxxxxxxxxx 或 Mxxxxxxxxxxxxxxxxxxxxxx',
    pattern: /^basc|^M[a-zA-Z0-9]/
  },
  tableId: {
    key: 'VITE_TABLE_ID',
    label: 'Table ID',
    placeholder: 'tblxxxxxxxxxxxxxxxxxxxxxx',
    pattern: /^tbl/
  }
}

/**
 * 从环境变量加载配置
 */
export function loadFromEnv() {
  const config = {}

  Object.entries(CONFIG_FIELDS).forEach(([field, config]) => {
    config[field] = import.meta.env[config.key] || ''
  })

  return config
}

/**
 * 从本地存储加载配置
 */
export function loadFromStorage() {
  try {
    const stored = localStorage.getItem(CONFIG_KEY)
    if (stored) {
      return JSON.parse(stored)
    }
  } catch (error) {
    console.error('从本地存储加载配置失败:', error)
  }
  return null
}

/**
 * 保存配置到本地存储
 */
export function saveToStorage(config) {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config))
    return true
  } catch (error) {
    console.error('保存配置到本地存储失败:', error)
    return false
  }
}

/**
 * 清除本地存储的配置
 */
export function clearStorage() {
  try {
    localStorage.removeItem(CONFIG_KEY)
    return true
  } catch (error) {
    console.error('清除本地存储配置失败:', error)
    return false
  }
}

/**
 * 合并配置（环境变量优先）
 */
export function mergeConfig() {
  const envConfig = loadFromEnv()
  const storedConfig = loadFromStorage()

  return {
    appId: envConfig.appId || storedConfig?.appId || '',
    appSecret: envConfig.appSecret || storedConfig?.appSecret || '',
    appToken: envConfig.appToken || storedConfig?.appToken || '',
    tableId: envConfig.tableId || storedConfig?.tableId || ''
  }
}

/**
 * 验证配置是否完整
 */
export function validateConfig(config) {
  if (!config) return { valid: false, missing: [] }

  const missing = []

  Object.entries(CONFIG_FIELDS).forEach(([field, fieldConfig]) => {
    const value = config[field]

    if (!value || value === fieldConfig.placeholder) {
      missing.push(fieldConfig.label)
      return
    }

    if (fieldConfig.pattern && !fieldConfig.pattern.test(value)) {
      missing.push(`${fieldConfig.label} (格式错误)`)
    }

    if (fieldConfig.minLength && value.length < fieldConfig.minLength) {
      missing.push(`${fieldConfig.label} (长度不足)`)
    }
  })

  return {
    valid: missing.length === 0,
    missing
  }
}

/**
 * 生成 .env.local 格式的配置文本
 */
export function generateEnvFile(config) {
  if (!config) return ''

  const lines = []

  lines.push('# 飞书应用配置')
  lines.push('# 自动生成的配置，请复制到 .env.local 文件中')
  lines.push('')

  Object.entries(CONFIG_FIELDS).forEach(([field, fieldConfig]) => {
    const value = config[field] || ''
    lines.push(`${fieldConfig.key}=${value}`)
  })

  return lines.join('\n')
}

/**
 * 检查配置是否使用了默认占位符
 */
export function hasPlaceholders(config) {
  if (!config) return true

  return Object.entries(CONFIG_FIELDS).some(([field, fieldConfig]) => {
    const value = config[field]
    return !value || value === fieldConfig.placeholder
  })
}

/**
 * 获取配置完整度信息
 */
export function getConfigStatus(config) {
  if (!config) {
    return {
      complete: false,
      percentage: 0,
      missing: Object.values(CONFIG_FIELDS).map(f => f.label)
    }
  }

  const validation = validateConfig(config)
  const totalFields = Object.keys(CONFIG_FIELDS).length
  const validFields = totalFields - validation.missing.length

  return {
    complete: validation.valid,
    percentage: Math.round((validFields / totalFields) * 100),
    missing: validation.missing
  }
}

export default {
  CONFIG_FIELDS,
  loadFromEnv,
  loadFromStorage,
  saveToStorage,
  clearStorage,
  mergeConfig,
  validateConfig,
  generateEnvFile,
  hasPlaceholders,
  getConfigStatus
}