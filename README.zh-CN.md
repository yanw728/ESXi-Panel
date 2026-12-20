# ESXi-Panel · 我的机器

本分支基于 [Hostwarden](https://github.com/fdaforno/hostwarden)。保留上游许可证和署名。界面使用 Angular i18n，默认构建简体中文，后端与上游一致。部分动态提示仍是英文。

在 web/ui 目录运行 `npm ci` 并使用 `npm run build` 生成中文界面。使用 `npx ng extract-i18n --format=json --output-path=src/locale` 提取消息，按 ID 更新 zh-Hans.json。英文构建使用 `npm run build -- --localize=false`。

在仓库根目录运行 `docker build -t esxi-panel:local .` 构建 Linux 镜像。部署参数见上游 README。首次启动前设置独立管理员密码和加密密钥，限制管理入口并核验主机证书与 SSH 指纹。
