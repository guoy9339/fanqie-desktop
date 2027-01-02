# 番茄清单 · 自习室版

Windows 桌面清单、番茄计时器和置顶便利贴。用清单安排当天的学习，切换到沉浸模式专注，或在其他窗口旁保留便利贴。三个界面共用一个计时器。

倒计时中途点「结束并记录」会保留实际用时，不增加完整番茄数。右侧「今日统计」显示已结束的专注和各任务用时，点「查看明细」可回顾当天。统计页的专注日历按自然年排列，点日期可查看那一天。单日任务点日历图标选新日期即可改期。

打开任务详情，在「专注番茄」下查看累计用时。专注时，右侧显示本轮已用时间，暂停和休息期间不增加。带「约」的累计用时包含按当前番茄时长折算的旧记录或手动补记。

**开发从这里开始**　[开发进度](docs/开发进度.md) · [开发约定](AGENTS.md) · [待办](TODO.md) · [更新记录](CHANGELOG.md)

[项目架构](docs/项目架构.md) · [UI 设计规范](docs/UI设计规范.md) · [数据存储说明](docs/数据存储说明.md) · [功能清单](docs/功能清单.md) · [桌面使用说明](使用说明.txt)

![任务详情预览](效果预览/任务详情.png)

## 新窗口接手

在 Codex 中打开这个仓库根目录，直接描述要改的功能。项目约定写在 AGENTS.md。查看进度时以当前分支、实际文件、最近提交和未提交差异为准。源文件位于 src，生成目录 build 和 dist 可以重建。日常数据在项目外。

## 本机开发

Windows x64，.NET Framework 4.8，WebView2 Runtime，PowerShell。无需登录。以下命令在仓库根目录执行。

| 目的 | PowerShell 命令 |
| --- | --- |
| 只编译开发版 | `./scripts/build.ps1` |
| 编译并打开隔离开发版 | `./scripts/dev.ps1` |
| 快速编译和检查两个版本 | `./scripts/test.ps1 -Quick` |
| 完整界面回归 | `./scripts/test.ps1` |
| 模拟首次安装和升级 | `./tests/install-sandbox.ps1` |
| 构建正式程序 | `./scripts/build.ps1 -Mode Release` |
| 生成已校验的本地压缩包 | `./scripts/package.ps1` |
| 预演本机程序更新 | `./scripts/install.ps1` |

开发版默认使用 build/Dev/test-profile。编译前关闭同一构建目录里的测试程序。打包脚本只输出 dist 中的 ZIP，不发布。运行 Release 会读取正式数据。确需更新本机版时，先备份并正常退出日常使用的程序，再使用 `./scripts/install.ps1 -Apply`。更新脚本保留旧程序副本和原有云配置。模拟安装目录的程序也是 Release，不能用作隔离调试。

完整回归需要 Edge、Node.js 和 Playwright。脚本优先使用项目 node_modules，其次查找本机 Codex 附带运行时。当前已在该运行时验证。没有附带依赖时可用 Node.js 22 和 `npm install --no-save --package-lock=false playwright` 准备测试依赖。测试页使用临时数据，拦截对外请求，截图写入 test-results。

## 来源

- 清单和计时逻辑基于 [leo8796/fanqie](https://github.com/leo8796/fanqie/tree/8491788dddb7d92cfd79294b37e55f6f57ad5a7b)。[主页面](src/web/index.html) · [桌面窗口](src/desktop/Desktop.cs)。
- [DeskSill](https://github.com/mmmmiss/DeskSill/tree/bd25cb567a74dfbc45affc93dd3edfe769e62f90) 提供界面参考及随附房间图片。使用六张 2560 × 1440 图片和六段 Mixkit 自然环境录音。[许可](src/web/room/LICENSE) · [上游素材说明](src/web/room/ASSETS-LICENSE.md)。
- WebView2、Firebase JS 和 SortableJS 的第三方许可在 [runtime](src/runtime/) 目录。各上游代码与素材适用各自的许可。
