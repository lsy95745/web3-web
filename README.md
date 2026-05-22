# web3-web

基于 React + Vite + [viem](https://viem.sh) 的简单 Web3 钱包连接示例。

## 功能

- 检测浏览器钱包（MetaMask 等）
- 连接钱包并显示地址
- 查询 ETH 余额与链 ID
- 监听账户 / 链切换

## 快速开始

```bash
npm install
npm run dev
```

浏览器打开控制台提示的本地地址（默认 `http://localhost:5173`），并确保已安装 MetaMask 等 EIP-1193 钱包。

## 技术栈

- React 19 + TypeScript
- Vite 6
- viem（`createWalletClient` / `createPublicClient` + `custom` transport）

## 项目结构

```
src/
  router.tsx           # 路由配置
  App.tsx              # RouterProvider 入口
  components/Layout.tsx
  pages/Home.tsx       # Web3 钱包连接页
  lib/wallet.ts        # viem 钱包与链交互
```

路由：`/` 重定向至 `/home`，Web3 功能在 Home 页面。
