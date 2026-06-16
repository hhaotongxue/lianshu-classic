# lianshu-classic

This template should help get you started developing with Vue 3 in Vite.

## 本地调试 lianshu-editor

如果 `npm install` 后 lianshu-editor 被还原成 npm 正式版，执行以下命令重新链接本地包：

```sh
# 第一步：在 lianshu-editor 目录构建（如有新改动）
cd /Volumes/lianshu/code/lianshu/editor/lianshu-editor && npm run build

# 第二步：在本项目目录重新链接
cd /Volumes/lianshu/code/lianshu-local/lianshu-classic && npm link lianshu-editor
```

## Recommended IDE Setup

[VSCode](https://code.visualstudio.com/) + [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Compile and Minify for Production

```sh
npm run build
```

## Tauri 桌面应用构建

### 开发模式运行桌面应用

```sh
npm run tauri:dev
```

### 打包为 macOS 应用 (dmg)

⚠️ **构建前需要修改配置，构建后需要还原！**

#### 步骤 1: 修改 API 地址（构建前）

编辑 `src/utils/request.ts` 第 13 行：

```diff
- baseURL: '/api',
+ baseURL: 'https://api.lianshu.show/api',
```

#### 步骤 2: 执行构建1

```sh
npm run tauri:build
```

#### 步骤 3: 还原配置（构建后）

编辑 `src/utils/request.ts` 第 13 行改回：

```diff
- baseURL: 'https://api.lianshu.show/api',
+ baseURL: '/api',
```

或者直接运行：
```sh
git checkout src/utils/request.ts
```

#### 生成的文件位置

- `.app` 文件: `src-tauri/target/release/bundle/macos/炼书 Classic.app`
- `.dmg` 文件: `src-tauri/target/release/bundle/dmg/炼书 Classic_0.1.0_aarch64.dmg`

### 常见问题

1. **应用打开后闪退**: 删除数据库文件重新初始化
   ```sh
   rm ~/Library/Application\ Support/com.lianshu.classic/lianshu.db
   ```

2. **接口 CORS 报错**: 清除浏览器缓存或使用无痕模式

## 环境配置

### API 地址配置

- **本地开发**: 使用 `/api`，通过 vite proxy 转发
- **生产打包**: 需手动修改 `request.ts` 为完整 URL
