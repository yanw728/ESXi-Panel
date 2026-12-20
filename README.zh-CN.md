# ESXi-Panel · 我的机器

[English](README.md) | 简体中文

**在一个地方管理多台独立 ESXi 主机的开源 Web 控制台。**

本仓库是 [Hostwarden](https://github.com/fdaforno/hostwarden) 的 fork。上游项目、许可证和第三方组件署名均予保留。本 fork 的默认界面是简体中文，产品在界面中显示为「我的机器」。

> ESXi-Panel / Hostwarden 不是 VMware 或 Broadcom 的产品，也与它们没有附属、认可或支持关系。详见 [许可与合规](#许可与合规) 和 [商标](#商标)。

## 这个项目做什么

ESXi-Panel 提供一套简单的管理界面和 API，调用 ESXi 主机上已有的标准管理命令（`vim-cmd`、`esxcli`、`vmkfstools`）。管理员本来就可以在主机自己的 shell 里完成同样的操作；本项目只是减少手工输入。

它**不是**用来绕过 vCenter Server 或其他产品许可的工具。它不能替代 vCenter Server，不会解锁需要许可的功能，也不会给主机增加主机本身没有的能力。

它适合家庭实验室和测试环境，不面向生产。实用之处在于自动化：通过 REST API 和 Terraform provider，可以把虚拟机写成代码，快速搭建可丢弃的测试系统。

它把多台独立 ESXi 主机收拢到同一个控制台：虚拟机生命周期、模板与克隆、主机间迁移、备份、计划任务、监控、用户与角色、REST API。它以一个小容器运行在主机旁边，主机上不需要安装任何软件。

![Hostwarden 演示：清单、主机摘要、监控、网络、从云镜像部署虚拟机、控制台、快照](docs/media/hostwarden-demo.gif)

> 上面的演示录自真实的 ESXi 8 主机。更高画质版本见 [`docs/media/hostwarden-demo.mp4`](docs/media/hostwarden-demo.mp4)。截图和演示仍来自上游界面，部分文字可能是英文。

## 为什么需要它

独立 ESXi 主机本身就能做虚拟化，但管理是分散的：

- 每台主机各有一套 Host Client，没有跨主机清单；
- 克隆、模板、备份、把虚拟机搬到另一台主机，都要手工完成；
- 有的主机管理 API 只能查询，依赖该 API 的自动化工具无法创建或修改对象。

ESXi-Panel 面向家庭实验室和测试环境补上这一块。它通过主机管理 API 读取清单，通过 SSH 执行变更，使用主机上已有的管理工具，以及你登记的管理员凭据。把主机加进来之后，就可以在一个地方手工管理，或交给自动化。

## 和上游的关系

本仓库按 GitHub fork 的方式维护：

- 上游仓库：[fdaforno/hostwarden](https://github.com/fdaforno/hostwarden)
- 许可证仍是 [Apache License 2.0](LICENSE)，第三方组件清单见 [NOTICE](NOTICE)
- 后端、API、部署方式和上游保持一致；程序名、环境变量仍使用 `hostwarden` / `HOSTWARDEN_*`
- 本 fork 目前相对上游的主要差别：
  - 默认构建简体中文界面
  - 虚拟机详情页把常用操作平铺在标题栏：开机、挂起、关机直接可见；电源、快照、克隆、备份点开后出现下一级菜单

同步上游时，建议保留本 fork 的中文界面和操作栏改动，再合并上游更新：

```bash
git remote add upstream https://github.com/fdaforno/hostwarden.git
git fetch upstream
git merge upstream/main
```

如果本地已经添加过 `upstream`，从 `git fetch upstream` 开始即可。

## 能做什么

### 一个控制台管理全部主机

- 登记任意数量的 ESXi 主机，在同一份清单里浏览。清单有四个视图：主机、虚拟机、存储、网络。
- 主机、虚拟机、数据存储和网络都有摘要页，容量和用量一目了然。
- 根摘要页显示**警报**：跨主机的磁盘健康状况（SMART 失败、重新分配扇区、温度过高），每 10 分钟刷新一次。
- **近期任务**面板记录每次操作、发起人和结果，包括通过 API 或 Terraform 发起的操作。
- 可跨主机搜索。

![主机摘要](docs/media/host-summary.png)

### 虚拟机

- **创建**虚拟机：向导会引导选择客户机操作系统、CPU、内存、磁盘、网络、SCSI 控制器和启动 ISO。
- **从云镜像部署**：克隆现成镜像（Rocky Linux、Ubuntu、Fedora、Debian，可从内置目录下载），首次启动时由 cloud-init 设置主机名、用户、SSH 密钥和软件包。一台新的 Linux 服务器大约一分钟就能就绪。
- 事后可以**编辑** CPU 和每插槽核心数、内存、磁盘（添加、扩容、删除，也可放到其他数据存储）、网卡、CD/DVD、USB 控制器、固件（BIOS/EFI）、启动延迟、CPU 和内存热添加、嵌套虚拟化、备注。如果变更需要关机，控制台会询问是否代为关机再开机。
- 可以把虚拟机**迁移存储**到同一主机的另一个数据存储。
- **电源**操作：打开电源、关闭电源、挂起、重置、关闭客户机操作系统、重新启动客户机操作系统。虚拟机详情页标题栏上，挂起位于开机和关机之间。
- **Web 控制台**：在浏览器里查看屏幕并使用键盘鼠标。可以放在可移动、可缩放的浮动窗口里，也可以单独开一个标签页。无需安装插件，浏览器也不需要直接访问主机。
- **快照**：创建、恢复、删除、全部删除。
- **克隆**虚拟机、转换成**模板**，以及从模板新建虚拟机。

![从云镜像部署](docs/media/new-vm-cloud-init.png)

![浮动窗口中的虚拟机控制台](docs/media/vm-console.png)

### 主机之间迁移

在**迁移**对话框里把虚拟机移到另一台主机。开始前会检查兼容性（CPU、剩余空间、网络），并说明接下来会发生什么：

- 已关机的虚拟机直接搬走；
- 两台主机 CPU 相同时，运行中的虚拟机会先挂起，搬过去后再从原状态恢复；
- CPU 不同时，会建议先关机，搬过去后再在目标主机上启动；
- 可选：运行中的虚拟机先在后台复制磁盘，只在最后一小段时间停机。

数据在两台主机之间直接传输，通道由本服务代为建立，并且只授权给源主机地址。如果数据存储是两台主机共享的，则完全不用复制。任何一步失败，虚拟机会回到原来的主机。细节见 [docs/migration.md](docs/migration.md)。

### 备份和计划任务

- 虚拟机运行时也可以**备份**，目标可以是任意数据存储或另一台主机。备份是磁盘和配置的独立、已合并副本。
- 可以把备份**恢复**成一台新虚拟机。
- 可以按小时、天或周**计划**备份和快照，并设置保留数量，超出的旧副本会自动删除。

### 监控

- 主机和虚拟机最近一小时的 CPU、内存、磁盘、网络实时图表。
- 每台主机和虚拟机的事件日志。
- **磁盘健康**：每个数据存储背后设备的 SMART / NVMe 健康状况，包括总体状态、重新分配/待处理/无法纠正扇区、介质错误、已用寿命和温度。重新分配扇区、SMART 异常、温度过高等会标红，并作为根摘要页上的**警报**跨主机汇总。后台每 10 分钟探测一次，也可以手动刷新。

![主机实时性能](docs/media/host-monitor.png)

### 主机配置

- **网络**：虚拟交换机、端口组和 VLAN、物理适配器。
- **服务**：启动、停止、重新启动主机服务，并选择哪些服务随主机启动。
- **时间**：主机时钟和 NTP 服务器。
- **维护模式**、重新引导和关机。
- **数据存储浏览器**：浏览、上传、删除文件，从 URL 直接把 ISO 下载到数据存储，以及登记数据存储上已经存在的虚拟机。
- 只读的 `esxcli` 控制台，用于快速诊断。

![虚拟交换机和端口组](docs/media/host-networks.png)

### 用户和安全

- **本地认证**（用户名/密码），以及通过外部身份提供方（例如 Keycloak）的 **OIDC 单点登录**。管理员配置完成后，登录页会出现「使用 OIDC 登录」。
- **细粒度角色**：管理员按区域授权，包括管理虚拟机、管理主机、管理存储、管理用户、控制台访问。OIDC 组可以映射到角色，用户登录后自动获得对应权限。
- 主机凭据加密保存，API 不会把它们返回。
- 控制台和全部管理流量都经过本服务：用户只需要能访问本服务，不必直接访问主机。

### 自动化

- 完整的 **REST API**：Web 控制台能做的事，脚本都可以做。见 [docs/api.md](docs/api.md)。
- **Terraform provider** 可以把主机、网络、虚拟机、模板、快照、备份和计划任务写成代码，改一个属性就能在主机之间迁移。见 [terraform-provider-hostwarden](https://github.com/fdaforno/terraform-provider-hostwarden)。

```hcl
resource "hostwarden_vm" "web" {
  host_id   = data.hostwarden_host.main.id   # 改成另一台主机后，虚拟机会迁移过去
  datastore = "datastore1"
  name      = "web-01"
  guest_id  = "rockylinux_64Guest"

  cloud_image = "cloud-images/rocky-9.vmdk"
  num_cpus    = 2
  memory_mb   = 4096
  network     = "VM Network"

  cloud_init {
    hostname            = "web-01"
    ssh_authorized_keys = [file("~/.ssh/id_ed25519.pub")]
    packages            = ["nginx"]
  }
}
```

## 开始使用

### 要求

- 一台或多台运行 **VMware ESXi 8** 的主机（在 8.0 U3 上开发和测试）。
- 每台主机都已**启用 SSH**（Host Client：*管理 > 服务 > TSM-SSH > 启动*），并准备好 `root` 或同等权限用户的凭据。
- 一台能通过 443 和 22 端口访问这些主机的机器，并安装 Docker；若从源码构建，则需要 Go 和 Node.js。

### 运行

请克隆本 fork，不要把上游地址当成本仓库的安装来源：

```bash
git clone https://github.com/yanw728/ESXi-Panel.git
cd ESXi-Panel
docker build -t esxi-panel .

docker run -d --name esxi-panel --restart unless-stopped \
  -p 8080:8080 \
  -v esxi-panel-data:/data \
  -e HOSTWARDEN_ADMIN_PASSWORD='choose-a-password' \
  esxi-panel
```

打开 `http://<你的机器>:8080`，用 `admin` 和刚才设置的密码登录，然后添加第一台主机：**添加主机**，填入地址和凭据。清单会自行填充。

请妥善保存 `/data` 卷：里面有用户、已登记主机及其加密凭据，以及加密密钥。

也可以用 Compose：

```bash
HOSTWARDEN_ADMIN_PASSWORD='choose-a-password' docker compose up -d --build
```

当前 `docker-compose.yml` 仍使用上游的服务名、镜像名和卷名 `hostwarden`。

### 需要知道的事

- 本服务自身不提供 HTTPS。如果要暴露到可信网络之外，请放在负责 TLS 终止的反向代理后面。
- 如果启动时没有设置 `HOSTWARDEN_ADMIN_PASSWORD`，初始账户是 `admin` / `admin`，控制台会要求立刻修改。
- 首次启动前请设置独立的管理员密码和加密密钥，限制管理入口，并核验主机证书与 SSH 指纹。
- 默认构建是简体中文。部分动态提示、任务名和上游文档仍可能是英文。
- 更多设置、从源码构建和内部实现见 [docs/development.md](docs/development.md)。

从源码构建中文界面：

```bash
cd web/ui
npm ci
npm run build
```

提取待翻译消息：

```bash
npx ng extract-i18n --format=json --output-path=src/locale
```

然后按消息 ID 更新 `src/locale/zh-Hans.json`。英文界面使用 `npm run build -- --localize=false`。

## 限制

本项目只能做独立 ESXi 主机本身能做的事：

- 修改虚拟机硬件前必须先关机（控制台可以代为完成这次电源循环）。
- 磁盘只能扩容，不能缩小；虚拟机还有快照时也不能扩容。
- 运行中虚拟机的迁移不是热迁移：挂起或重启期间会有短暂停止。本项目不做热迁移。
- 没有集群：没有高可用、自动负载均衡，也没有分布式交换机。

## 仓库结构

| 路径 | 内容 |
|---|---|
| `cmd/`、`internal/` | 服务端（Go） |
| `web/ui/` | Web 控制台（Angular、[Clarity Design System](https://clarity.design)） |
| `docs/` | API 参考、开发说明、设计说明 |
| `README.md` | 英文说明 |
| `README.zh-CN.md` | 本文件 |

Terraform provider 在单独的仓库：[terraform-provider-hostwarden](https://github.com/fdaforno/terraform-provider-hostwarden)。

## 获取帮助

- 使用和部署：先看本文件，以及 [docs/development.md](docs/development.md)、[docs/api.md](docs/api.md)、[docs/migration.md](docs/migration.md)。
- 本 fork 的问题：通过本仓库的 Pull Request 讨论改动。当前仓库未开放 Issues。
- 上游功能、缺陷和原始文档：到 [fdaforno/hostwarden](https://github.com/fdaforno/hostwarden) 查看。

## 维护与贡献

- 上游项目由 Hostwarden 原作者维护。
- 本 fork 由 [yanw728](https://github.com/yanw728) 维护，主要用于简体中文界面和本仓库中的界面调整。
- 欢迎通过 Pull Request 提交修正。改界面时请同步更新 `web/ui/src/locale/zh-Hans.json`，并保证 `npm run build` 能通过。

## 许可证

[Apache License 2.0](LICENSE)。本项目使用的开源组件许可证列在 [NOTICE](NOTICE)。

## 许可与合规

本项目是从零编写的管理客户端。它不包含、也不分发 VMware 专有软件；所使用的开源库按其自身许可证使用（见 [NOTICE](NOTICE)）。

- 它用你提供的凭据连接主机，只使用主机自己提供的接口和管理工具。
- 它不修补、修改或替换虚拟化平台，也不会打开主机许可证未包含的功能。
- 它不是用来规避 vCenter Server 或其他产品许可的：它只是代你执行主机已经提供给管理员的标准命令。
- 它从不修改许可证密钥或许可设置，只显示主机报告的许可证名称。

你需要自行确认：无论是否使用本项目，你使用这些主机的方式都符合获得虚拟化平台时所接受的许可协议。如果不确定，请向厂商确认。

## 商标

VMware、ESXi、vSphere 和 vCenter 是 Broadcom Inc. 和/或其子公司的注册商标或商标。这里使用这些名称，只为标识本项目所对接的软件。本项目是独立项目，与 Broadcom 或 VMware 没有附属、认可、赞助或支持关系。

## 免责声明

本项目按现状提供，不作任何形式的保证。请自行承担使用风险；在交给不能丢失的机器之前，先在可以承受损失的机器上试用。
