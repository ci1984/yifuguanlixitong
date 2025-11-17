# 飞书库存管理系统

基于 Vue 3 + Element Plus + Node.js 的库存管理系统，使用飞书多维表格作为云端数据库。

**📅 最后更新：2025-11-17**

## 功能特性

- 🚀 **全栈应用**：Vue 3 前端 + Node.js 后端代理架构
- 📊 **飞书多维表格**：免费额度内的云端数据库
- 🖼️ **修复的图片上传**：完整的后端代理上传机制
- 📱 **响应式设计**：完美适配 PC 端和移动端
- 🔒 **安全隔离**：敏感信息完全隔离，代码库不含任何 secret
- 🎨 **现代化 UI**：基于 Element Plus 的美观界面
- 🛡️ **CORS 解决**：后端代理解决跨域问题

## 技术栈

### 前端
- **Vue 3** - 响应式前端框架
- **Element Plus** - Vue 3 UI 组件库
- **Vite 5** - 快速构建工具
- **Axios** - HTTP 客户端
- **Day.js** - 日期处理库

### 后端
- **Node.js** - JavaScript 运行时
- **Express** - Web 应用框架
- **Multer** - 文件上传中间件
- **Form-Data** - 表单数据处理
- **Axios** - HTTP 客户端（后端）

## 项目结构

```
yifuguanlixitong/
├─ src/                            # 前端源代码
│  ├─ api/
│  │  └─ feishu.js                 # 飞书 API 封装
│  ├─ components/
│  │  ├─ InForm.vue                # 入库表单组件
│  │  └─ OutForm.vue               # 出库表单组件
│  ├─ views/
│  │  ├─ Home.vue                  # 主页面
│  │  └─ Test.vue                  # 测试页面
│  ├─ utils/
│  │  └─ compress.js               # 图片压缩工具
│  ├─ App.vue                      # 根组件
│  ├─ main.js                      # 入口文件
│  └─ router.js                    # 路由配置
├─ backend/                        # 后端代理服务器
│  ├─ server.js                    # 服务器主文件
│  ├─ package.json                 # 后端依赖
│  └─ .env.example                 # 环境变量模板
├─ public/                         # 静态资源
├─ .env.example                    # 前端环境变量模板
├─ .gitignore                      # Git 忽略文件
├─ vite.config.js                  # Vite 配置
├─ package.json                    # 前端项目依赖
└─ README.md                       # 项目说明
```

## 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/ci1984/yifuguanlixitong.git
cd yifuguanlixitong
```

### 2. 安装前端依赖

```bash
npm install
```

### 3. 安装后端依赖

```bash
cd backend
npm install
cd ..
```

### 4. 配置环境变量

#### 前端配置
```bash
cp .env.example .env.local
```

编辑 `.env.local` 文件，填入您的飞书应用信息：

```env
VITE_APP_ID=你的应用ID
VITE_APP_SECRET=重置后的应用密钥
VITE_APP_TOKEN=你的base_app_token
VITE_TABLE_ID=你的table_id
```

#### 后端配置
```bash
cp backend/.env.example backend/.env
```

编辑 `backend/.env` 文件：

```env
FEISHU_APP_ID=你的应用ID
FEISHU_APP_SECRET=重置后的应用密钥
FEISHU_APP_TOKEN=你的base_app_token
FEISHU_TABLE_ID=你的table_id
PORT=3000
```

### 5. 启动服务器

启动后端代理服务器：
```bash
cd backend
npm start
```

启动前端开发服务器：
```bash
# 新开一个终端窗口
npm run dev
```

访问 http://localhost:5173 查看应用。

## 飞书配置步骤

### 1. 创建飞书应用

1. 访问 [飞书开放平台](https://open.feishu.cn/)
2. 创建企业自建应用
3. 获取 `App ID` 和 `App Secret`

### 2. 获取权限

在应用权限页面申请以下权限：

- `bitable:app` - 查看、评论和管理多维表格
- `drive:drive` - 查看云文档

### 3. 创建多维表格

1. 在飞书中创建多维表格
2. 设置字段（必须使用中文列名）：

| 字段名 | 类型 | 说明 |
|--------|------|------|
| 商品编码 | 文本 | 允许重复 |
| 商品图片 | 附件 | 单张图片 |
| 成本价格 | 数字 | 2位小数 |
| 厂家 | 文本 | 可选 |
| 衣服类型 | 下选 | 上衣、下衣、鞋子 |
| 尺码 | 文本 | 可选 |
| 入库量 | 数字 | 整数 |
| 入库日期 | 日期 | 精确到分钟 |
| 出库量 | 数字 | 出库时写入 |
| 出库时间 | 日期 | 出库时写入 |
| 出库类型 | 下选 | 出售、退货 |
| 出库价格 | 数字 | 出库时写入 |
| 库存量 | 公式 | =入库量-出库量 |
| 库存金额 | 公式 | =库存量×成本价格 |
| 库存总金额 | 公式 | 汇总行用 |
| 毛利润 | 公式 | =(出库价格-成本价格)×出库量 |

### 4. 获取 Token 信息

1. 在飞书多维表格中打开开发者工具
2. 获取 `App Token` 和 `Table ID`

## 构建部署

### 本地构建

```bash
npm run build
```

构建后的文件在 `dist/` 目录中。

### GitHub Pages 部署

1. 在 GitHub 仓库设置中启用 GitHub Pages
2. 选择 `gh-pages` 分支作为源

```bash
# 构建并部署到 GitHub Pages
npm run build
git add dist -f
git commit -m "Build for GitHub Pages"
git subtree push --prefix dist origin gh-pages
```

访问 `https://<用户名>.github.io/<仓库名>` 查看部署的应用。

## 开发命令

| 命令 | 说明 |
|------|------|
| `npm install` | 安装项目依赖 |
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 构建生产版本 |
| `npm run preview` | 预览构建结果 |
| `npm run lint` | 代码检查和修复 |

## 安全说明

- ✅ `.env.local` 已加入 `.gitignore`，不会被提交到 Git
- ✅ 代码库中不包含任何敏感信息
- ✅ 构建产物为纯静态文件，不含密钥
- ✅ 飞书 API token 自动刷新机制

## 常见问题

### Q: 如何获取飞书的 App Token？

A: 在飞书多维表格页面，按 F12 打开开发者工具，在 Console 中执行：

```javascript
window.location.href.split('/')[6] // 获取 App Token
```

### Q: 图片上传失败怎么办？

A: 检查以下几点：
1. 飞书应用是否有文件上传权限
2. 图片格式是否支持（JPG/PNG）
3. 图片压缩后是否仍超过 2MB

### Q: token 获取失败怎么解决？

A:
1. 检查 `App ID` 和 `App Secret` 是否正确
2. 重置 `App Secret` 并更新配置
3. 确认应用权限已正确配置

## 贡献

欢迎提交 Issue 和 Pull Request 来完善这个项目。

## 许可证

MIT License

---

**注意**：请确保遵守飞书开放平台的使用条款和 API 限制。