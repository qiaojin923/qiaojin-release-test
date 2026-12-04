# npm OIDC Release Lab

独立的 npm 发布演练仓库，包含一个主包和一个被主包依赖的子包。

流程：**构建候选 → 验证 demo/产物 → 人工接受 → 上传 GitHub Release → 查看审批清单 → Environment 审批 → OIDC 发布**。

- [操作手册与人工步骤](docs/RUNBOOK.md)
- [0.0.2：体验审批前发布清单](docs/TRY-0.0.2.md)
- [演练进度与证据](docs/STATUS.md)

`build-candidate.yml` 模拟独立构建系统，只构建、pack 和保存产物，没有 npm 发布权限。`publish-ng.yml` 只下载并发布已验收 tgz，不重新构建或 pack。

主包为 `qiaojin-oidc-lab-sdk`，子包为 `@qiaojin/oidc-lab-core`；两个 CI 候选已经构建成功，见进度页。

首次 `0.0.0` 由包维护者本地手动发布，之后再配置 Trusted Publisher，最后通过 GitHub 发布 `0.0.1`。仓库中不保存 npm token。
