# 演练进度

更新日期：2026-11-27（北京时间）。以下“完成”只代表相应步骤；首次 OIDC 发布和部分成功后的恢复已经完成；两包 0.0.1 及 special 均已回读确认。

| 步骤 | 状态 | 证据 |
| --- | --- | --- |
| 独立公开仓库 | 完成 | [qiaojin923/npm-oidc-release-lab](https://github.com/qiaojin923/npm-oidc-release-lab) |
| 发布助手本地测试 | 完成，10/10 | 临时 tgz、依赖顺序、输入限制、字节校验、部分失败恢复 |
| GitHub runner 发布助手测试 | 完成 | [成功运行 45851330925](https://github.com/qiaojin923/npm-oidc-release-lab/actions/runs/45851330925) |
| GitHub 构建 / pack / 消费者验证 0.0.0 | 完成 | [成功运行 45851416190](https://github.com/qiaojin923/npm-oidc-release-lab/actions/runs/45851416190) |
| GitHub 构建 / pack / 消费者验证 0.0.1 | 完成 | [成功运行 45851448665](https://github.com/qiaojin923/npm-oidc-release-lab/actions/runs/45851448665) |
| CI artifact 下载 | 完成 | 本地 downloads/seed 与 downloads/candidate |
| 下载后的 SHA256 与安装调用检查 | 完成 | 两批 tgz 安装后输出 Hello, release lab! |
| 源码 / Git 提交元数据 / CI tgz 内容检查 | 完成，指定内容零命中 | 全新 Git 历史，提交使用 GitHub noreply 邮箱 |
| Environment 门禁配置 | 完成 | npm-production；只允许 main；required reviewer=qiaojin923；允许自己审批 |
| 人工候选确认 | 用户已要求继续演练 | 下载候选的校验和安装调用检查再次通过 |
| 人工发布两个 0.0.0 | 完成，registry 已回读 | 两包 0.0.0 存在，主包依赖子包 0.0.0，special 指向 0.0.0 |
| 人工配置两个 Trusted Publisher | 用户确认完成 | 两包均已经实际 OIDC 发布验证 |
| GitHub Release 上传 0.0.1 | 完成 | [npm-0.0.1-b1](https://github.com/qiaojin923/npm-oidc-release-lab/releases/tag/npm-0.0.1-b1)，两份原始 tgz 与 SHA256SUMS |
| 助手提前启动的 dry run | 已由用户取消 | [运行 45856409030](https://github.com/qiaojin923/npm-oidc-release-lab/actions/runs/45856409030) |
| 用户亲自上传 | 完成 | [npm-0.0.1-b1-manual](https://github.com/qiaojin923/npm-oidc-release-lab/releases/tag/npm-0.0.1-b1-manual)，附件摘要已核对 |
| 用户亲自 dry run 和审批 | 完成 | [成功运行 45858199215](https://github.com/qiaojin923/npm-oidc-release-lab/actions/runs/45858199215) |
| 首次真实 OIDC 发布 | 子包被接受后因等待可见超时，现已恢复 | [运行 45859020883](https://github.com/qiaojin923/npm-oidc-release-lab/actions/runs/45859020883) 在等待子包可见时超时；网页显示子包 0.0.1 为 Validating，子包信任为 Valid |
| 等待 npm 版本可见的修正 | 已通过真实发布验证 | 约 12 秒改为约 5 分钟；新增延迟可见及超时不重复提交测试 |
| 错误身份拒绝 / 审批拒绝 | 尚未执行 | 见 RUNBOOK.md 第 7 节 |
| 实际部分成功后的恢复 | 完成 | [成功运行 45860757797](https://github.com/qiaojin923/npm-oidc-release-lab/actions/runs/45860757797)：子包 reuse，主包 publish；两包字节与候选一致，special 均为 0.0.1 |
| npm registry 安装调用 | 完成 | 只安装主包 0.0.1，自动获取子包 0.0.1，输出 Hello, release lab! |
| 故意设置错误身份后的恢复 | 尚未执行 | 见 RUNBOOK.md 第 7 节 |
| 审批前可见的发布清单 | 本地测试通过，待用户启动新运行验证 UI | 只读 preview → Summary 审批清单 → npm-production 审批 → OIDC publish；已对现成 Release 验证 review 无需 OIDC |
| 0.0.2 新流程演练 | 构建、下载和产物校验完成，等待用户上传和预览 | [构建 45866332194](https://github.com/qiaojin923/npm-oidc-release-lab/actions/runs/45866332194)；downloads/0.0.2；SHA256、版本、精确依赖和安装调用均通过；见 [0.0.2 专项步骤](TRY-0.0.2.md) |

两个包：`qiaojin-oidc-lab-sdk` 与 `@qiaojin/oidc-lab-core`。npm 首发与信任配置由用户完成；助手没有代点审批或创建 npm token。

0.0.0/0.0.1 构建产物来自代码提交 `8407bceedd833cceb92a65c0e18501ed8b5df612`；0.0.2 来自 `b0a3ce9f71fea636e1e83dc58ef552a9e681e577`。手册/状态更新不重新打包候选；已经验收的 tgz 应继续复用。

用户已明确要求亲手完成演练操作：上传、触发 workflow、审批等由用户执行，助手提供命令并只读检查结果。提前上传的 Release 和等待审批的运行已如实记录，后续不由助手代执行。

0.0.2 本轮分工更新：用户授权助手负责构建和下载校验，助手发现已有成功构建后直接下载其原始 artifact，没有重复构建；上传、启动预览和审批仍由用户操作。
