# 0.0.2：体验审批前发布清单

本轮两个包都使用 `0.0.2`，GitHub Release tag 为 `npm-0.0.2-b2`，npm dist-tag 为 `special`。主包精确依赖子包 `0.0.2`。已有信任配置沿用，不需要再手动首发。

**本轮由助手负责构建结果确认、下载和产物校验；上传、启动预览和审批由你执行。** 真实发布也由你决定并执行。助手不会代点审批。

构建 [45866332194](https://github.com/qiaojin923/npm-oidc-release-lab/actions/runs/45866332194) 已成功，助手已下载到 `downloads/0.0.2`，通过两份 tgz 的 SHA256、包版本、精确依赖和安装调用校验。你直接从第 3 步上传开始，第 1、2 步保留供参考，无需重复执行。

本轮 `SHA256SUMS SHA256`：`ab7ed52a5b0b433628bea9ff14f79d6d35cfc658b09dce740b7f2e356935315d`。

## 1. 触发构建

```bash
cd /Users/admin/Desktop/ai-workflow/npm-oidc-release-lab
gh workflow run build-candidate.yml --repo qiaojin923/npm-oidc-release-lab --ref main -f version=0.0.2
gh run list --repo qiaojin923/npm-oidc-release-lab --workflow build-candidate.yml --limit 5
```

找到标题 `Build candidate 0.0.2` 的运行，等待成功。这里会生成 dist、在 dist 内执行 npm pack，并收集 tgz、校验文件和 demo；不会发布 npm。记下该次运行的 ID，替换下一步的 `RUN_ID`。

## 2. 下载和验收

```bash
gh run download RUN_ID --repo qiaojin923/npm-oidc-release-lab --name candidate-0.0.2 --dir downloads/0.0.2
npm ci --prefix scripts/npm-release --ignore-scripts --registry=https://registry.npmjs.org/
node scripts/check-candidate.mjs downloads/0.0.2/npm-tgz
python3 -m http.server 8765 --directory downloads/0.0.2
```

下载目录应为空或尚不存在。检查应输出 `Consumer verified: Hello, release lab!`。浏览器打开 <http://localhost:8765/demo/>，确认 `Release lab 0.0.2` 和 `Hello, release lab!`，然后在终端 Ctrl+C 停止服务。

## 3. 上传已验收产物

```bash
node scripts/npm-release/release.mjs upload ./downloads/0.0.2/npm-tgz npm-0.0.2-b2
```

命令自动创建 GitHub Release 并上传三份文件：

- `qiaojin-oidc-lab-core-0.0.2.tgz`
- `qiaojin-oidc-lab-sdk-0.0.2.tgz`
- `SHA256SUMS`

保留终端打印的 Release URL 和 `SHA256SUMS SHA256`，发给助手核对。这一步不会启动 npm 发布。

## 4. 预览新审批流程

```bash
node scripts/npm-release/release.mjs start ./downloads/0.0.2/npm-tgz npm-0.0.2-b2 special --dry-run
```

打开命令打印的 Actions 链接，等待 **Review release artifacts** 成功。此时发布 job 等待审批，先在本次运行的 **Summary** 向下找到 **Release review**，核对：

| 字段 | 本轮预期 |
| --- | --- |
| Mode | DRY RUN — no npm publish |
| Release tag | npm-0.0.2-b2 |
| npm dist-tag | special |
| 子包版本 / 动作 | @qiaojin/oidc-lab-core / 0.0.2 / publish |
| 主包版本 / 动作 | qiaojin-oidc-lab-sdk / 0.0.2 / publish |
| tgz 链接和 SHA256 | 对应第 3 步的原始附件 |
| SHA256SUMS 摘要 | 与第 3 步终端输出一致 |

两个版本尚未发布时，计划应为 `publish`。这里表示将来的动作；本次 dry run 不执行 npm publish。

确认清单后，再点 **Review deployments → npm-production → Approve and deploy**。审批弹窗不展示完整清单，清单位于同一次运行的 Summary。dry run 全绿后，把运行链接发给助手检查。

## 5. 真实发布

只有准备好实际发布时，才执行这条去掉 `--dry-run` 的命令：

```bash
node scripts/npm-release/release.mjs start ./downloads/0.0.2/npm-tgz npm-0.0.2-b2 special
```

打开这次新运行，先查看 **Summary → Release review**。应显示 **REAL PUBLISH — after npm-production approval**，两个版本仍为 `0.0.2`，dist-tag 为 `special`。**这次点击 Approve and deploy 后会真实发布 npm**：先子包，等待 npm 可见，再主包。

若 npm 正在 Validating，保留同一批文件，等待并交给助手读日志；恢复步骤见 [操作手册第 6.6 节](RUNBOOK.md#66-npm-接受上传后仍在-validating)。

运行成功后检查：

```bash
npm view @qiaojin/oidc-lab-core@0.0.2 version --registry=https://registry.npmjs.org/
npm view qiaojin-oidc-lab-sdk@0.0.2 version dependencies --registry=https://registry.npmjs.org/
npm dist-tag ls @qiaojin/oidc-lab-core --registry=https://registry.npmjs.org/
npm dist-tag ls qiaojin-oidc-lab-sdk --registry=https://registry.npmjs.org/
```

预期两个包都有 `0.0.2`，主包依赖子包 `0.0.2`，两个 `special` 均指向 `0.0.2`，`latest` 仍为 `0.0.0`。助手随后回读摘要并验证 registry 安装调用。
