# web3-web

基于 React + Vite + [Reown AppKit](https://docs.reown.com/appkit) + [wagmi](https://wagmi.sh) 的 Web3 钱包连接示例。

## 功能

- **AppKit 弹窗**：统一连接 MetaMask、WalletConnect、Coinbase 等钱包
- 导航栏与首页均提供 `AppKitButton` 连接入口
- 显示地址、ETH 余额、链 ID、连接方式
- 支持 Ethereum Mainnet 与 Sepolia

## 快速开始

```bash
npm install
cp .env.example .env
# 编辑 .env，填入 Reown / WalletConnect Project ID
npm run dev
```

在 [Reown Dashboard](https://dashboard.reown.com/)（原 WalletConnect Cloud）创建项目后，将 `VITE_WALLETCONNECT_PROJECT_ID` 写入 `.env`，并**重启**开发服务器。

## 技术栈

- React 19 + TypeScript + Vite 6
- @reown/appkit + @reown/appkit-adapter-wagmi
- wagmi + viem + @tanstack/react-query

## 项目结构

```
src/
  lib/appkit.ts              # AppKit + WagmiAdapter 初始化
  providers/Web3Provider.tsx # WagmiProvider + QueryClientProvider
  pages/Home.tsx             # 钱包连接与账户信息
  components/Layout.tsx      # 导航栏 AppKitButton
```

路由：`/` 重定向至 `/home`。

在web3-web项目中
MyToken2612合约地址为 0x557c5d193Ee8ECAa4322262885814634f698d485
TokenBank合约地址为 0x71cDff603110ea77f0663Ac8Ca1A5c7e9Aa197A8
新建TokenBanky页面  调用合约TokenBank 里的permitDeposit在前端签名授权存款
在TokenBank页面 新增功能 调用合约TokenBank里的depositWithPermit2在前端签名存款