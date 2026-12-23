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

## AI 判题

将 `api/.env.example` 复制为 `api/.env`，填写：

```dotenv
AI_BASE_URL=https://服务商地址/v1
AI_MODEL=模型名称
AI_API_KEY=服务密钥
```

地址填写 OpenAI 兼容 API 的基础路径，服务会请求其 `/chat/completions`；模型需支持该接口及普通文本消息。密钥仅由 API 进程读取，不能放入 Vite 的 `VITE_` 变量或前端代码。配置文件不要提交到仓库。点击“AI 判题”会向所配置的服务商发送题目、答案和词汇相关上下文；结果仅供参考，学习记录以用户自评为准。接口不可用时仍可使用规则匹配和自评。

## 墨墨

在“设置与数据”填写墨墨开放 API Token，读取云词本或查询单词。Token 仅存于当前页面内存，并随请求传给本地 API 后转发至墨墨，不会写入本地学习记录或备份。切换页面或刷新后需要重新输入。只调用读取接口，不修改墨墨数据。

云词本导入单词拼写；墨墨单词查询尝试读取该账号提供的个人释义和例句。没有返回资料时，词汇显示为未填写释义，可通过编辑补充。缺少相应材料的词不会进入该类型练习。导入同名单词仅补充空字段，不覆盖已有内容。

墨墨开放 API 文档：https://open.maimemo.com/ 。真实账户和所选 AI 服务仍需自行联调。

## 检查

```sh
cd api && npm test
cd ../web && pnpm build
```
