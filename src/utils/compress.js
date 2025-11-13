/**
 * 图片压缩工具
 * 支持多种格式压缩，默认限制最大 2MB
 */

/**
 * 压缩图片文件
 * @param {File} file 原始文件
 * @param {Object} options 压缩选项
 * @param {number} options.maxSize 最大文件大小（字节），默认 2MB
 * @param {number} options.maxWidth 最大宽度，默认 1920
 * @param {number} options.maxHeight 最大高度，默认 1080
 * @param {number} options.quality 压缩质量 0-1，默认 0.8
 * @returns {Promise<File>} 压缩后的文件
 */
export function compressImage(file, options = {}) {
  return new Promise((resolve, reject) => {
    // 配置默认参数
    const {
      maxSize = 2 * 1024 * 1024, // 2MB
      maxWidth = 1920,
      maxHeight = 1080,
      quality = 0.8
    } = options

    // 如果文件已经小于限制大小，直接返回
    if (file.size <= maxSize) {
      resolve(file)
      return
    }

    // 检查文件类型
    if (!file.type.startsWith('image/')) {
      reject(new Error('只支持图片文件'))
      return
    }

    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()

    // 设置文件加载
    img.onload = function() {
      // 计算压缩后的尺寸
      let { width, height } = calculateSize(img.width, img.height, maxWidth, maxHeight)

      canvas.width = width
      canvas.height = height

      // 绘制压缩后的图片
      ctx.drawImage(img, 0, 0, width, height)

      // 转换为 Blob
      canvas.toBlob(function(blob) {
        // 检查压缩后的大小
        if (blob.size > maxSize) {
          // 如果还是太大，继续降低质量
          compressRecursively(canvas, maxSize, quality)
            .then(resolve)
            .catch(reject)
        } else {
          // 创建压缩后的文件
          const compressedFile = new File([blob], file.name, {
            type: file.type,
            lastModified: Date.now()
          })
          resolve(compressedFile)
        }
      }, file.type, quality)
    }

    img.onerror = function() {
      reject(new Error('图片加载失败'))
    }

    // 加载图片
    const reader = new FileReader()
    reader.onload = function(e) {
      img.src = e.target.result
    }
    reader.onerror = function() {
      reject(new Error('文件读取失败'))
    }
    reader.readAsDataURL(file)
  })
}

/**
 * 递归压缩，直到文件大小满足要求
 * @param {HTMLCanvasElement} canvas 画布元素
 * @param {number} maxSize 最大大小
 * @param {number} currentQuality 当前质量
 * @param {number} step 质量递减步长
 * @returns {Promise<File>}
 */
function compressRecursively(canvas, maxSize, currentQuality, step = 0.1) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(function(blob) {
      if (blob.size <= maxSize || currentQuality <= 0.1) {
        // 获取原始文件名和类型
        const originalType = canvas.toDataURL().split(':')[1].split(';')[0]
        const fileName = `compressed_${Date.now()}.${originalType.split('/')[1]}`

        const file = new File([blob], fileName, {
          type: originalType,
          lastModified: Date.now()
        })
        resolve(file)
      } else {
        // 继续降低质量压缩
        compressRecursively(canvas, maxSize, currentQuality - step, step)
          .then(resolve)
          .catch(reject)
      }
    }, 'image/jpeg', currentQuality) // 统一转为 jpeg 格式以获得更好的压缩效果
  })
}

/**
 * 计算压缩后的尺寸，保持宽高比
 * @param {number} width 原始宽度
 * @param {number} height 原始高度
 * @param {number} maxWidth 最大宽度
 * @param {number} maxHeight 最大高度
 * @returns {Object} {width, height}
 */
function calculateSize(width, height, maxWidth, maxHeight) {
  let newWidth = width
  let newHeight = height

  // 如果宽度超出限制
  if (width > maxWidth) {
    newWidth = maxWidth
    newHeight = (height * maxWidth) / width
  }

  // 如果高度仍超出限制（以宽度调整后的高度为准）
  if (newHeight > maxHeight) {
    newHeight = maxHeight
    newWidth = (width * maxHeight) / height
  }

  return {
    width: Math.round(newWidth),
    height: Math.round(newHeight)
  }
}

/**
 * 批量压缩图片
 * @param {File[]} files 文件列表
 * @param {Object} options 压缩选项
 * @param {Function} onProgress 进度回调 (index, total)
 * @returns {Promise<File[]>} 压缩后的文件列表
 */
export async function compressImages(files, options = {}, onProgress = null) {
  const results = []

  for (let i = 0; i < files.length; i++) {
    try {
      const compressed = await compressImage(files[i], options)
      results.push(compressed)

      // 调用进度回调
      if (onProgress && typeof onProgress === 'function') {
        onProgress(i + 1, files.length)
      }
    } catch (error) {
      console.error(`压缩第 ${i + 1} 张图片失败:`, error)
      // 压缩失败时使用原文件
      results.push(files[i])
    }
  }

  return results
}

/**
 * 预览压缩结果
 * @param {File} file 压缩后的文件
 * @returns {Promise<string>} 图片预览 URL
 */
export function createPreview(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('无效的图片文件'))
      return
    }

    const reader = new FileReader()
    reader.onload = function(e) {
      resolve(e.target.result)
    }
    reader.onerror = function() {
      reject(new Error('预览生成失败'))
    }
    reader.readAsDataURL(file)
  })
}

/**
 * 格式化文件大小显示
 * @param {number} bytes 字节数
 * @returns {string} 格式化后的大小
 */
export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B'

  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export default {
  compressImage,
  compressImages,
  createPreview,
  formatFileSize
}