# Task: 多媒体素材管理平台开发

## Plan
- [ ] 初始化 Supabase 与 数据库设计
  - [ ] 初始化 Supabase 项目 [✓]
  - [ ] 执行数据库迁移 (profiles, categories, assets, tags, asset_tags)
  - [ ] 创建存储桶 (assets)
  - [ ] 设置 RLS 策略
- [ ] 基础框架与认证实现
  - [ ] 更新 index.css 与 tailwind.config.js 主题设置
  - [ ] 实现登录页面 (@/pages/Login.tsx)
  - [ ] 配置 AuthContext 与 RouteGuard
- [ ] 分类管理功能 (Category Management)
  - [ ] 分类 API 封装 (@/db/api.ts)
  - [ ] 分类管理页面与 CRUD 交互
- [ ] 素材管理功能 (Asset Management)
  - [ ] 封装文件上传 Hook 与 Lottie 校验逻辑
  - [ ] 实现 PNG 图片上传与列表展示
  - [ ] 实现 Lottie 动画上传与列表展示
  - [ ] 实现素材详情预览 (大图查看, Lottie 控制)
- [ ] 搜索与标签系统
  - [ ] 实现全局搜索中心
  - [ ] 实现标签库管理与自动打标
- [ ] UI 优化与测试
  - [ ] 响应式适配 (移动端兼容)
  - [ ] 权限校验 (管理员/普通用户)
  - [ ] Lint 检查与修复

## Notes
- 存储桶名称: assets
- 素材类型: png, lottie (json)
- Lottie 预览库: lottie-react
