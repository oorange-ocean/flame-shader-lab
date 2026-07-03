# Life Flame Shader Lab

给设计师使用的“人生焰火”WebGL 设计资产工作台。

## 本机开发

```bash
npm install
npm run dev
```

默认地址是 `http://localhost:3100`。

## 本地生产部署

1. 准备环境变量：

```bash
cp .env.example .env
openssl rand -hex 32
```

把生成的随机字符串填进 `.env` 的 `AUTH_SECRET`。内网 HTTP 部署时保持 `COOKIE_SECURE=false`。

2. 构建并启动：

```bash
npm run deploy:local
```

这个命令适合临时前台启动。要作为本机后台服务运行，可以使用 macOS LaunchAgent：

```bash
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.life-flame.shader-lab.plist
launchctl kickstart -k gui/$(id -u)/com.life-flame.shader-lab
```

停止服务：

```bash
launchctl bootout gui/$(id -u) ~/Library/LaunchAgents/com.life-flame.shader-lab.plist
```

3. 查看本机内网 IP：

```bash
ipconfig getifaddr en0
```

同一内网里的其他人访问：

```text
http://你的内网IP:3100
```

## 数据位置

注册用户和每个人的设计资产保存在本机 `data/` 目录中。这个目录不会提交到 Git。

LaunchAgent 日志在 `~/Library/Logs/flame-shader-lab.log` 和 `~/Library/Logs/flame-shader-lab.error.log`。
