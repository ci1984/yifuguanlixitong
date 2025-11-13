/**
 * 飞书 API 连接测试工具
 */

import feishuAPI from '../api/feishu.js'

/**
 * 测试 token 获取
 */
export async function testTokenConnection() {
  console.log('🔐 开始测试飞书 token 获取...')

  try {
    const token = await feishuAPI.getAccessToken()
    console.log('✅ Token 获取成功!')
    console.log(`📝 Token 长度: ${token.length} 字符`)
    console.log(`🔑 Token 前缀: ${token.substring(0, 20)}...`)
    return { success: true, token }
  } catch (error) {
    console.error('❌ Token 获取失败!')
    console.error('🚨 错误信息:', error.message)
    return { success: false, error: error.message }
  }
}

/**
 * 测试表格连接
 */
export async function testTableConnection() {
  console.log('📊 开始测试飞书表格连接...')

  try {
    const result = await feishuAPI.queryRecords({ pageSize: 1 })
    console.log('✅ 表格连接成功!')
    console.log(`📈 记录总数: ${result.total || 0}`)
    console.log(`📄 当前页记录数: ${result.items?.length || 0}`)

    if (result.items && result.items.length > 0) {
      console.log('🎯 第一条记录的字段:', Object.keys(result.items[0].fields))
    }

    return { success: true, data: result }
  } catch (error) {
    console.error('❌ 表格连接失败!')
    console.error('🚨 错误信息:', error.message)

    // 分析常见错误
    if (error.message.includes('401')) {
      console.error('💡 可能原因: App ID 或 App Secret 错误')
    } else if (error.message.includes('403')) {
      console.error('💡 可能原因: 权限不足或 App Token 错误')
    } else if (error.message.includes('404')) {
      console.error('💡 可能原因: Table ID 错误')
    }

    return { success: false, error: error.message }
  }
}

/**
 * 测试环境变量配置
 */
export function testEnvironmentVariables() {
  console.log('⚙️ 检查环境变量配置...')

  const requiredVars = [
    'VITE_APP_ID',
    'VITE_APP_SECRET',
    'VITE_APP_TOKEN',
    'VITE_TABLE_ID'
  ]

  const config = {}
  const missing = []

  requiredVars.forEach(varName => {
    const value = import.meta.env[varName]
    config[varName] = value

    if (!value || value === 'your_app_id_here' || value === 'your_app_secret_here') {
      missing.push(varName)
    }
  })

  if (missing.length === 0) {
    console.log('✅ 所有环境变量配置正确!')
    console.log('🔧 配置摘要:')
    console.log(`   - APP_ID: ${config.VITE_APP_ID.substring(0, 8)}...`)
    console.log(`   - APP_SECRET: ${config.VITE_APP_SECRET ? '已配置' : '未配置'}`)
    console.log(`   - APP_TOKEN: ${config.VITE_APP_TOKEN.substring(0, 8)}...`)
    console.log(`   - TABLE_ID: ${config.VITE_TABLE_ID.substring(0, 8)}...`)
    return { success: true, config }
  } else {
    console.error('❌ 缺少以下环境变量:')
    missing.forEach(varName => {
      console.error(`   - ${varName}`)
    })
    return { success: false, missing }
  }
}

/**
 * 完整的连接测试
 */
export async function runFullConnectionTest() {
  console.log('🚀 开始完整的飞书 API 连接测试...')
  console.log('='.repeat(50))

  // 1. 测试环境变量
  console.log('\n1️⃣ 环境变量测试')
  const envTest = testEnvironmentVariables()
  if (!envTest.success) {
    return { success: false, stage: 'environment', error: '环境变量配置不完整' }
  }

  // 2. 测试 token 获取
  console.log('\n2️⃣ Token 获取测试')
  const tokenTest = await testTokenConnection()
  if (!tokenTest.success) {
    return { success: false, stage: 'token', error: tokenTest.error }
  }

  // 3. 测试表格连接
  console.log('\n3️⃣ 表格连接测试')
  const tableTest = await testTableConnection()
  if (!tableTest.success) {
    return { success: false, stage: 'table', error: tableTest.error }
  }

  console.log('\n🎉 所有测试通过! 飞书 API 连接正常')
  console.log('='.repeat(50))

  return {
    success: true,
    message: '飞书 API 连接测试全部通过',
    stages: {
      environment: envTest,
      token: tokenTest,
      table: tableTest
    }
  }
}

export default {
  testTokenConnection,
  testTableConnection,
  testEnvironmentVariables,
  runFullConnectionTest
}