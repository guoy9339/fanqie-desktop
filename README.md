# 番茄清单 · 自习室版

Windows 桌面番茄钟与任务管理工具。用清单安排当天的学习，在沉浸视图里专注，或在其他窗口旁保留一张置顶便利贴。三个界面共用同一个计时器。

![清单与计时器](效果预览/主窗口.png)

## 使用

- **计划**　今天、明天、未安排、周计划、周日历、月日历、项目和统计，可用数字键 1–8 切换。
- **专注**　支持倒计时、自由计时、短休息和长休息。选择「沉浸专注」收起清单，按 Esc 返回。
- **自习室**　可选六幅窗景、六种自然环境音、明暗主题与微动效果。环境音默认关闭。
- **快捷键**　Ctrl+K 搜索，N 新建任务，空格开始或暂停，Ctrl+Shift+P 开关便利贴。

![沉浸专注](效果预览/沉浸专注.png)

## 在 Windows 上编译

需要 Windows x64、.NET Framework 4.8 和 Microsoft Edge WebView2 Runtime。在仓库根目录打开 PowerShell，执行以下命令。

```powershell
.\源码\build.ps1
.\番茄清单.exe
```

保留程序旁的 `应用` 文件夹和 `番茄清单.exe.config`。首次编译会从空模板生成本机配置文件，已有配置不会被覆盖。浏览器联动为可选功能，详见[桌面使用说明](使用说明.txt)。

## 数据与配置

仓库只保存程序源码、依赖、界面资源和模拟数据截图。个人清单、账号登录状态、计时记录和本机备份均不在仓库内。

- 使用本机清单无需配置云服务。桌面程序沿用 `%LOCALAPPDATA%\FanqieDesktop`。同一用户下的多个版本共用这份数据和单实例锁。切换前先在头像菜单中导出备份，并退出运行中的版本。
- 多端同步需在本机配置 `应用/web/firebase-config.js`。参考 [配置模板](应用/web/firebase-config.example.js)，使用已启用邮箱登录且配置好访问规则的 Firebase 项目。该文件由 Git 忽略。请勿提交个人备份或服务账号密钥。
- 测试或试用时若需与正常数据隔离，可在编译桌面主程序时加入 C# 编译选项 `/define:TEST`。此模式使用程序目录下的 `test-profile` 和独立的进程锁。请使用空白云配置。

## 代码与素材来源

- 清单和计时逻辑基于 [leo8796/fanqie](https://github.com/leo8796/fanqie/tree/8491788dddb7d92cfd79294b37e55f6f57ad5a7b)。主界面见 [index.html](应用/web/index.html)，桌面窗口和便利贴通信见 [Desktop.cs](源码/Desktop.cs)。
- [DeskSill](https://github.com/mmmmiss/DeskSill/tree/bd25cb567a74dfbc45affc93dd3edfe769e62f90) 提供界面参考及随附书房图片。桌面版使用其中六张 2560 × 1440 图片和六段 Mixkit 自然环境录音。详见 [DeskSill 许可](应用/web/room/LICENSE)和[上游素材说明](应用/web/room/ASSETS-LICENSE.md)。界面实现见 [room.js](应用/web/room.js) 和 [room.css](应用/web/room.css)。
- WebView2、Firebase JS 和 SortableJS 的第三方许可在 [应用](应用/) 目录。各上游代码与素材适用各自的许可。
