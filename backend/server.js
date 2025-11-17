const express = require('express');
const multer = require('multer');
const axios = require('axios');
const cors = require('cors');
const FormData = require('form-data');
require('dotenv').config();

const app = express();

// 关键1：CORS 必须精确配置
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'], // 明确指定前端地址
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// 关键2：解析 JSON
app.use(express.json());

// 配置multer用于文件上传
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB限制
  }
});

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 关键4：确保路由路径和前端调用完全一致
app.post('/api/upload-to-feishu', upload.single('image'), async (req, res) => {
  console.log('🔍 收到请求:', req.file, req.body); // 调试日志

  try {
    // 关键5：验证必需参数
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { recordId, fieldName } = req.body;
    if (!recordId) {
      return res.status(400).json({ error: 'No recordId provided' });
    }

    console.log('✅ 参数验证通过:', {
      recordId,
      fieldName,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      mimeType: req.file.mimetype
    });

    // 关键6：获取飞书访问令牌
    const feishuToken = await getFeishuAccessToken();
    console.log('✅ 获取飞书token成功:', feishuToken.substring(0, 20) + '...');

    // 关键7：正确构建 FormData
    const formData = new FormData();
    formData.append('file', req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype
    });

    // 关键8：调用飞书 API（使用最简单的策略）
    const uploadUrl = `https://open.feishu.cn/open-apis/drive/v1/medias/upload_all?parent_type=bitable_image&parent_node=${recordId}&size=${req.file.size}&name=${encodeURIComponent(req.file.originalname)}`;

    console.log('🚀 开始上传到飞书:', uploadUrl);

    const response = await axios.post(uploadUrl, formData, {
      headers: {
        'Authorization': `Bearer ${feishuToken}`,
        ...formData.getHeaders(), // 自动设置正确的 Content-Type
      },
      timeout: 30000, // 给飞书API设置30秒超时
    });

    console.log('✅ 飞书API响应:', response.data);

    // 关键9：必须返回响应给前端
    if (response.data.code === 0) {
      const fileToken = response.data.data?.file_token || response.data.data?.token;

      if (fileToken) {
        console.log('🎉 上传成功! file_token:', fileToken);

        res.json({
          success: true,
          file_token: fileToken,
          data: response.data
        });
      } else {
        throw new Error('未找到file_token');
      }
    } else {
      throw new Error(`飞书API错误: ${response.data.msg}`);
    }

  } catch (error) {
    console.error('❌ 后端错误:', error.response?.data || error.message);

    // 关键10：错误也要返回响应，不能让它挂起
    res.status(error.response?.status || 500).json({
      success: false,
      error: 'Failed to upload to Feishu',
      details: error.response?.data || error.message
    });
  }
});

// 获取飞书访问令牌
async function getFeishuAccessToken() {
  try {
    const response = await axios.post('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
      app_id: process.env.FEISHU_APP_ID,
      app_secret: process.env.FEISHU_APP_SECRET
    });

    if (response.data.code === 0) {
      return response.data.app_access_token;
    } else {
      throw new Error(`获取访问令牌失败: ${response.data.msg}`);
    }
  } catch (error) {
    console.error('获取飞书访问令牌失败:', error);
    throw error;
  }
}

// 更新记录，添加附件
async function updateRecordWithAttachment(recordId, fieldName, fileToken, accessToken) {
  try {
    console.log('更新记录附件:', { recordId, fieldName, fileToken });

    const updateData = {
      fields: {
        [fieldName]: [{
          file_token: fileToken
        }]
      }
    };

    const response = await axios.put(
      `https://open.feishu.cn/open-apis/bitable/v1/apps/${process.env.FEISHU_APP_TOKEN}/tables/${process.env.FEISHU_TABLE_ID}/records/${recordId}`,
      updateData,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('记录更新响应:', response.data);

    if (response.data.code === 0) {
      console.log('✅ 记录更新成功');
    } else {
      console.warn('⚠️ 记录更新失败:', response.data.msg);
    }

  } catch (error) {
    console.error('更新记录失败:', error);
    // 不抛出错误，因为文件上传已经成功了
  }
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 飞书代理服务器运行在 http://localhost:${PORT}`);
  console.log(`健康检查: http://localhost:${PORT}/health`);
  console.log(`上传接口: http://localhost:${PORT}/api/upload-to-feishu`);
});