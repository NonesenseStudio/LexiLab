# LexiLab

Vue 3 词汇学习应用，学习记录保存在当前浏览器。Node.js API 代理墨墨请求和 AI 判题请求。

## 本地运行

需要 Node.js 22 或更新版本和 pnpm。分别在两个终端启动：

```sh
cd api
npm run dev
```

```sh
cd web
pnpm install
pnpm dev
```

打开 Vite 显示的地址。开发服务器将 `/api` 转发到 `127.0.0.1:3001`。修改 API 配置后重启 API 服务。服务默认仅监听本机；部署时应在可信服务端运行 API，并配置同源反向代理将 `/api` 转发给 API，使用 HTTPS 和适当的访问控制。`vite preview` 不提供该反向代理。

## 配置与使用

AI 判题、墨墨接口和数据处理说明见 [使用说明](web/README.md)。API 的配置示例见 [api/.env.example](api/.env.example)。

## 检查

```sh
cd api && npm test
cd ../web && pnpm build
```

## 项目文档

以下文档采用 [项目文档模板](https://github.com/NonesenseStudio/project-template)，尚待补充项目内容。

- [项目介绍](docs/PROJECT.md)
- [技术架构](docs/ARCHITECTURE.md)
- [开发状态](docs/DEV_STATUS.md)
- [技术决策记录](docs/DECISIONS.md)
- [功能变更记录](docs/CHANGELOG.md)
- [AI Agent 项目指引](AGENTS.md)
