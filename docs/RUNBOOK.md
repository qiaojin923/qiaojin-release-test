# npm OIDC 发布演练操作手册

本仓库只使用两个独立测试包。**首次版本由你手动发布，之后你配置 npm 信任，我们再一起执行 GitHub 发布。** 每个阶段都标明谁操作。

`0.0.1` 已完成。体验新审批流程请按 [0.0.2 专项步骤](TRY-0.0.2.md) 操作；第 6 节保留上一轮命令和恢复记录。

## 1. 本次演练的固定信息

| 项目 | 实际值 |
| --- | --- |
| GitHub 仓库 | `qiaojin923/npm-oidc-release-lab` |
| 本地目录 | `/Users/admin/Desktop/ai-workflow/npm-oidc-release-lab` |
| npm 登录用户名 | `qiaojin` |
| 主包 | `qiaojin-oidc-lab-sdk` |
| 主包依赖的子包 | `@qiaojin/oidc-lab-core` |
| 手动初始化版本 | 两包均为 `0.0.0` |
| 首次 OIDC 演练版本 | 两包均为 `0.0.1`，主包精确依赖子包 `0.0.1` |
| npm 演练通道 | `special` |
| 发布 workflow 文件名 | `publish-ng.yml` |
| GitHub Environment | `npm-production` |
| 可发布分支 | `main` |

`release_tag` 是 GitHub 上本批产物的存放位置，例如 `npm-0.0.1-b1`；`dist_tag` 是 npm 的安装通道，这里使用 `special`。实际包版本来自 tgz 内的 package.json，不由两个 tag 字段修改。

本仓库有两个相互独立的入口：

- **Build rehearsal candidate**（`build-candidate.yml`）：模拟构建系统，生成 dist、从 dist 执行一次 npm pack、生成 SHA256SUMS、验证消费者，再保存 Actions artifact。没有 OIDC 发布权限。
- **Publish demo packages to npm**（`publish-ng.yml`）：先在只读预览 job 下载已经上传的 Release 资产并生成审批清单，审批后再校验并 OIDC publish。不重新 build、pack 或做消费者测试。

## 2. 已由助手准备的内容

仓库、源码、发布脚本、构建 workflow、初始候选和本手册由助手准备。实际构建运行链接与下载结果见 [STATUS.md](STATUS.md)。

GitHub Environment 已设置：仅允许 main，required reviewer 为 `qiaojin923`。为了这次单账号演练，允许自己批准自己启动的运行；这会真实展示 Waiting / Approve / Reject 的审批过程。若要验证双人放行，在仓库 Settings → Environments → npm-production 将 reviewer 改为另一位实际协作者，并启用 Prevent self-review。该调整由你人工完成。

没有配置任何 npm token，也不会替你完成本地 npm 登录、手动首发、npm Trusted Publisher 设置或 Environment 审批。

## 3. 人工验收候选（你操作）

进入仓库：

```bash
cd /Users/admin/Desktop/ai-workflow/npm-oidc-release-lab
```

助手将两个 GitHub 构建的 artifact 分别下载到：

```text
downloads/
  seed/                       # GitHub 构建的 0.0.0
    npm-tgz/
      qiaojin-oidc-lab-core-0.0.0.tgz
      qiaojin-oidc-lab-sdk-0.0.0.tgz
      SHA256SUMS
    packages/{core,sdk}/dist/
    demo/index.html
  candidate/                  # GitHub 构建的 0.0.1
    npm-tgz/
      qiaojin-oidc-lab-core-0.0.1.tgz
      qiaojin-oidc-lab-sdk-0.0.1.tgz
      SHA256SUMS
    packages/{core,sdk}/dist/
    demo/index.html
```

确认两个构建都成功，再在本机验证下载完整：

```bash
(cd downloads/seed/npm-tgz && shasum -a 256 -c SHA256SUMS)
(cd downloads/candidate/npm-tgz && shasum -a 256 -c SHA256SUMS)
```

所有文件应显示 `OK`。查看 demo：

```bash
python3 -m http.server 8765 --directory downloads/candidate
```

浏览器打开 <http://localhost:8765/demo/>，应显示 `Release lab 0.0.1` 和 **Hello, release lab!**。看完在终端 Ctrl+C 关闭服务。不要直接双击 HTML，模块需要通过 HTTP 加载。

如需再验证 tgz 安装和主包对 scoped 子包的调用：

```bash
node scripts/check-candidate.mjs downloads/candidate/npm-tgz
```

预期输出 `Consumer verified: Hello, release lab!`。它只在临时目录安装包并执行调用，不发布 npm。

## 4. 手动首次发布 0.0.0（你操作；先子包后主包）

先登录并确认用户名：

```bash
npm login --auth-type=web --registry=https://registry.npmjs.org/
npm whoami --registry=https://registry.npmjs.org/
```

浏览器中的登录、2FA/安全确认由你完成。`whoami` 应输出 **qiaojin**；账号不对时先切换。不要把登录 token 或验证码粘贴到聊天或仓库。

发布构建出来的原始 tgz，**先子包**：

```bash
npm publish ./downloads/seed/npm-tgz/qiaojin-oidc-lab-core-0.0.0.tgz --access public --tag special --ignore-scripts --provenance=false --registry=https://registry.npmjs.org/
```

成功后再发主包：

```bash
npm publish ./downloads/seed/npm-tgz/qiaojin-oidc-lab-sdk-0.0.0.tgz --access public --tag special --ignore-scripts --provenance=false --registry=https://registry.npmjs.org/
```

上述两条是真实 npm 首发命令；如果提示 OTP/2FA，请按 npm 指示由你完成。若提示同版本已存在，先核实是不是你已经发成功，不要换文件硬覆盖。包名可用性检查只是准备时的查询，不构成包名预留。

回读确认：

```bash
npm view @qiaojin/oidc-lab-core@0.0.0 version repository.url --registry=https://registry.npmjs.org/
npm view qiaojin-oidc-lab-sdk@0.0.0 version dependencies repository.url --registry=https://registry.npmjs.org/
npm dist-tag ls @qiaojin/oidc-lab-core --registry=https://registry.npmjs.org/
npm dist-tag ls qiaojin-oidc-lab-sdk --registry=https://registry.npmjs.org/
```

应看到两个版本为 `0.0.0`，主包依赖 `@qiaojin/oidc-lab-core: 0.0.0`，repository 为本测试仓库，`special: 0.0.0`。

**完成后告诉助手“两个 0.0.0 已手动发布”即可；不需要发送任何凭据。** 助手会只读检查 registry。

## 5. 配置两个包的 npm Trusted Publisher（你操作）

推荐命令行配置。以下命令由你执行，助手不代替登录、2FA 或修改 npm 信任。

### 5.1 前置检查

两个包必须已完成第 4 节的 `0.0.0` 首发，你的 npm 账号 `qiaojin` 必须有写权限，并且账号已启用 2FA。`gh auth login` 的登录态不能替代 npm 登录。

本机 npm 10.9.2 不提供这里需要的 trust 命令；以下通过 `npx` 临时运行固定的 npm 11.21.0，无需全局升级。命令和参数已用该版本随包提供的 `npm-trust.md` 及 `trust github/list/revoke --help` 核对。npm trust 要求 npm 11.15.0 或以上。

```bash
cd /Users/admin/Desktop/ai-workflow/npm-oidc-release-lab
npx --yes --registry=https://registry.npmjs.org/ npm@11.21.0 login --auth-type=web --registry=https://registry.npmjs.org/
npx --yes --registry=https://registry.npmjs.org/ npm@11.21.0 whoami --registry=https://registry.npmjs.org/
```

`whoami` 应返回 `qiaojin`；已登录且账号正确时可跳过 login。未开启 2FA 时，先执行以下命令并按交互提示完成设置；也可以到 npm 账号设置完成：

```bash
npx --yes --registry=https://registry.npmjs.org/ npm@11.21.0 profile enable-2fa auth-and-writes --registry=https://registry.npmjs.org/
```

### 5.2 分别创建两个包的信任

先配置子包：

```bash
npx --yes --registry=https://registry.npmjs.org/ npm@11.21.0 trust github @qiaojin/oidc-lab-core \
  --repository=qiaojin923/npm-oidc-release-lab \
  --file=publish-ng.yml \
  --environment=npm-production \
  --allow-publish \
  --registry=https://registry.npmjs.org/
```

成功后配置主包：

```bash
npx --yes --registry=https://registry.npmjs.org/ npm@11.21.0 trust github qiaojin-oidc-lab-sdk \
  --repository=qiaojin923/npm-oidc-release-lab \
  --file=publish-ng.yml \
  --environment=npm-production \
  --allow-publish \
  --registry=https://registry.npmjs.org/
```

按命令提示确认，并由你完成可能弹出的浏览器验证或 2FA。外层 `npx --yes` 仅确认运行指定 npm 版本；这里未给内层 trust 加 `--yes`，因此仍保留创建配置的确认。

**两个包都要配，主包配置不会自动授权子包。** `qiaojin923` 是 GitHub 用户名，`qiaojin` 是 npm 用户名；`--file` 只填文件名，不带 `.github/workflows/`。`--allow-publish` 授予本流程使用的直接发布权限。网页端的 `npm stage publish` 始终允许，本流程不使用暂存发布；无需另加 `--allow-stage-publish`。这两条命令只建立信任，不会发布包，也不用把本地 npm token 放进 GitHub。

### 5.3 回读确认

```bash
npx --yes --registry=https://registry.npmjs.org/ npm@11.21.0 trust list @qiaojin/oidc-lab-core --json --registry=https://registry.npmjs.org/
npx --yes --registry=https://registry.npmjs.org/ npm@11.21.0 trust list qiaojin-oidc-lab-sdk --json --registry=https://registry.npmjs.org/
```

逐一核对 GitHub 仓库、workflow、Environment 以及 publish 权限是否与上面一致。不要只确认命令退出成功。

如果提示已存在配置，先用 `trust list` 查看：配置正确则直接保留；确需替换时，取查询返回的实际 ID，撤销对应配置后，再执行第 5.2 节对应包的创建命令。以下是子包示例，`TRUST_ID` 必须替换，主包操作时同时更换包名：

```bash
npx --yes --registry=https://registry.npmjs.org/ npm@11.21.0 trust revoke @qiaojin/oidc-lab-core --id=TRUST_ID --registry=https://registry.npmjs.org/
```

### 5.4 网页备用入口

如命令行验证无法完成，分别打开两个包页面 → Settings → Trusted Publisher，选择 GitHub Actions：

- <https://www.npmjs.com/package/@qiaojin/oidc-lab-core>
- <https://www.npmjs.com/package/qiaojin-oidc-lab-sdk>

| npm 设置字段 | 填什么 |
| --- | --- |
| Organization or user | `qiaojin923`（GitHub 用户名，和 npm 用户名不同） |
| Repository | `npm-oidc-release-lab` |
| Workflow filename | `publish-ng.yml`（只填文件名，不带目录） |
| Environment name | `npm-production` |
| Allowed actions | 勾选 **Allow npm publish**；网页端 npm stage publish 始终允许，但本流程不使用暂存发布 |
| Allow npm dist-tag | 本演练不调用独立 dist-tag 管理命令，可不勾选 |

保存每个包的配置。不要把 `build-candidate.yml` 填成发布 workflow。新配置创建后应在 **2 天内完成首次成功的 OIDC 发布**；过期则删除重建。

**完成后告诉助手“两个包的信任已配置，可以演练 0.0.1”。** 随后由你按第 6 节亲自上传、预览和发布，助手提供命令并检查结果。

## 6. 亲自上传现成 tgz、预览和发布（全部由你执行）

本节的上传、启动 workflow 和审批都由你操作；助手只准备说明、读取状态和检查结果。每一步确认成功后再进行下一步。发布消费已验收的构建产物，不重新编译或 npm pack。

### 6.0 本轮演练的已有状态

2026-11-27（北京时间），助手提前上传了 `npm-0.0.1-b1`，并启动 dry run `45856409030`，尚未执行真实 npm 发布。为让你亲自走完上传步骤，本轮改用新的 GitHub Release tag `npm-0.0.1-b1-manual`，仍使用原来的 0.0.1 tgz，不改变 npm 版本。

先由你取消提前启动的 dry run，不要批准它：

```bash
gh run cancel 45856409030 --repo qiaojin923/npm-oidc-release-lab
```

若已结束则先查看状态，无需重复取消。旧的 Release 可以保留作记录；接下来的命令均使用新 tag，避免与已经存在的 Release 冲突。

### 6.1 确认本地产物

```bash
cd /Users/admin/Desktop/ai-workflow/npm-oidc-release-lab
npm ci --prefix scripts/npm-release --ignore-scripts --registry=https://registry.npmjs.org/
ls -lh downloads/candidate/npm-tgz
node scripts/check-candidate.mjs downloads/candidate/npm-tgz
```

目录中应有以下三份文件，检查应输出 `Consumer verified: Hello, release lab!`：

```text
qiaojin-oidc-lab-core-0.0.1.tgz
qiaojin-oidc-lab-sdk-0.0.1.tgz
SHA256SUMS
```

这些文件已从 GitHub 构建 `45851448665` 下载。若在另一台机器从零下载，在一个尚不存在或为空的目录执行：

```bash
gh run download 45851448665 --repo qiaojin923/npm-oidc-release-lab --name candidate-0.0.1 --dir downloads/candidate
```

已有文件时跳过下载，保留同一批已验收字节。demo 验收见第 3 节；这里上传的是 npm 产物。

### 6.2 上传：创建 GitHub Release 并上传附件

```bash
node scripts/npm-release/release.mjs upload ./downloads/candidate/npm-tgz npm-0.0.1-b1-manual
```

这一条命令会读取并校验本地 `SHA256SUMS` 和 tgz，创建 tag 为 `npm-0.0.1-b1-manual` 的普通 GitHub Release，并自动上传上述三份文件。无需网页逐个上传，也无需打包整个目录。它不会启动发布 workflow 或发布 npm。

成功后终端会打印 Release URL 和 `SHA256SUMS SHA256`。打开 URL 查看 Assets，或执行：

```bash
gh release view npm-0.0.1-b1-manual --repo qiaojin923/npm-oidc-release-lab --json tagName,assets,url
```

确认三个附件齐全。upload 不标记 Latest，不锁死 tag/资产。如果失败，先把错误给助手检查，不要重新打包。

**到这里可以停下，把上传结果发给助手检查。**

### 6.3 预览：启动 dry run

上传检查通过后，由你执行：

```bash
node scripts/npm-release/release.mjs start ./downloads/candidate/npm-tgz npm-0.0.1-b1-manual special --dry-run
```

其中 `npm-0.0.1-b1-manual` 是定位附件的 GitHub Release tag，`special` 是 npm 发布使用的 dist-tag。start 自动计算并传入校验文件摘要，无需编辑 manifest。它会打印 Actions 运行链接。

打开运行链接，先等待 **Review release artifacts** job 成功，再点击左侧 **Summary**，向下查看该 job 的 **Release review** 清单。审批之前清单就已生成，包含：

- 本次是 **DRY RUN** 还是 **REAL PUBLISH**。
- GitHub Release tag 及其链接。
- npm dist-tag，例如 special。
- 每个包的实际版本、计划动作 publish/reuse、tgz 下载链接和 SHA256。
- SHA256SUMS 文件链接及本次启动绑定的摘要。

版本来自 tgz 内的 package.json。点击 tgz 链接可下载产物，或打开 Release 的 Assets 核对三份附件。preview job 只有只读权限，没有 OIDC 发布权限，也不重新 build/pack。

确认清单与验收候选一致后，才点击 **Review deployments**，勾选 `npm-production`，点击 **Approve and deploy**。审批弹窗本身不嵌入完整清单；先在同一次运行的 Summary 查看。dry run 也保留人工审批，用于演练门禁；不要用其他运行的审批页面。发布 job 的名称同时显示主包版本、npm dist-tag 和 Release tag。

运行完成应全绿，Summary 中两个包的计划为：

```text
@qiaojin/oidc-lab-core   0.0.1   publish
qiaojin-oidc-lab-sdk     0.0.1   publish
```

这里的 publish 表示计划动作，dry run 不执行 npm publish，也不能据此判定 OIDC 已通过。把运行链接发给助手检查，通过后再继续下一步。

### 6.4 真实发布

由你执行与预览相同的命令，去掉 `--dry-run`：

```bash
node scripts/npm-release/release.mjs start ./downloads/candidate/npm-tgz npm-0.0.1-b1-manual special
```

打开这次新运行的链接，等待只读预览成功，先在 **Summary → Review release artifacts → Release review** 检查清单。确认 Mode 是 **REAL PUBLISH**、版本和 dist-tag 正确后，再由你批准 `npm-production`。这一步批准后 runner 会真实发布 npm：先子包、再主包。runner 使用自己的 OIDC 身份，不读取你的本地 npm 登录。

### 6.5 发布后回读和安装检查

运行成功后，由你执行：

```bash
npm view @qiaojin/oidc-lab-core@0.0.1 version --registry=https://registry.npmjs.org/
npm view qiaojin-oidc-lab-sdk@0.0.1 version dependencies --registry=https://registry.npmjs.org/
npm dist-tag ls @qiaojin/oidc-lab-core --registry=https://registry.npmjs.org/
npm dist-tag ls qiaojin-oidc-lab-sdk --registry=https://registry.npmjs.org/
```

预期两包都有 0.0.1，主包依赖子包 0.0.1，两个 `special` 都指向 0.0.1。首次发布保持之前的 `latest` 指向不变。助手还会只安装 registry 上的主包指定版本，验证依赖自动解析及调用结果。

### 6.6 npm 接受上传后仍在 Validating

真实运行 `45859020883` 已演练到此情况：npm 接受子包 0.0.1，网页 Versions 显示 `Validating`（自动审核尚未完成），公开 registry 暂时查不到版本。此时子包 Trusted Publisher 已显示 Valid，但不能据此认定版本已公开。主包因等待子包可用而未开始发布。

旧脚本约 12 秒就超时；修正后每 10 秒查询一次，最多等待约 5 分钟，并输出等待进度。超过等待时间仍停止后续包，明确说明上传已接受、可见性尚未确认；不会在等待循环中反复提交 npm publish。npm 审核可能超过 5 分钟，这种情况下需要停止并等 npm 完成。

你打开子包 npm 页面 → Versions，确认 0.0.1 从 Validating 变成 Published，再执行：

```bash
npm view @qiaojin/oidc-lab-core@0.0.1 version --registry=https://registry.npmjs.org/
npm dist-tag ls @qiaojin/oidc-lab-core --registry=https://registry.npmjs.org/
```

应看到版本 0.0.1 和 special: 0.0.1。然后由你重新执行第 6.4 节的 start，启动使用当前 main 代码的新运行，不要点旧运行的 Re-run。候选 tgz 和 Release tag 均复用原值，不重新 pack 或上传。新运行校验子包字节后显示 reuse，只发布主包；主包也可能经历 Validating。若审核失败，先查看 npm 页面给出的原因并告诉助手，不要立刻换版本号重发。

本轮恢复已成功：运行 `45860757797` 校验并复用了子包，只提交主包；等待 npm 处理后，两包 0.0.1 的 special 均已回读确认，产物摘要与原始候选一致。

### 6.7 相同产物重试

发布核对通过后，由你再次执行第 6.4 节的 start 并审批。预期两包都显示 `reuse`，无需重新发布；这验证相同产物重试不会造成冲突。若部分失败，也先保留原文件，让助手读日志确认后，再按同一批文件恢复。

## 7. 允许 / 拒绝 / 中途失败恢复（首次成功后逐项进行）

这部分只在本测试仓库和两个测试包执行。**构建触发、下载、验收、上传、启动发布、npm 配置改动，以及每次 Environment 批准/拒绝均由你按手册执行**；助手准备命令并检查结果。需要写入 npm 的负向测试必须使用尚未发布的新版本；用已成功的 0.0.1 重试只会 reuse，不能测试身份拒绝。

### 7.1 Environment 拒绝

你对新候选启动 dry run。你在 Review deployments 点击 **Reject**。运行应停止；npm 不出现新版本。随后重新 start 并 Approve，应进入计划检查。

### 7.2 错误 workflow 和错误 Environment

本轮 `0.0.2` 用于体验新审批流程。身份拒绝演练另用尚未发布的 `0.0.3`：将第 8 节命令的版本替换为 `0.0.3`、Release tag 替换为 `npm-0.0.3-b3`，构建、下载、验收并上传后，你先改子包的 npm trust：

1. 暂时删除子包原正确配置，避免仍有其他正确配置授权。新建 GitHub Publisher，其他字段保持原值，Workflow filename 故意填 `denied.yml`，并允许 npm publish。
2. 你以 0.0.3 的同一批文件启动真实发布并批准 Environment；应在子包 npm publish 时拒绝，主包也未发布。
3. 由你删除错误配置，再新建：workflow 恢复 `publish-ng.yml`，Environment 故意填 `npm-denied`。重复真实 start 和人工批准；应再次拒绝。
4. 若要验证错误 repository，也可以在同一子包配置中改填另一个测试 repository，保持没有正确配置同时存在；运行同样应拒绝。不要让错误 repository 指向工作仓库。

助手检查每次 Actions 错误和 npm 状态，区分身份拒绝与网络/输入失败。dry run 全绿不算负向验证完成。

### 7.3 子包成功、主包失败，再恢复

仍使用未完整发布的同一批 `0.0.3`：

1. **你操作**：将子包 trust 恢复第 5 节的正确值；将主包 trust 改为错误 `denied.yml`，不要保留主包其他正确配置。
2. **你操作**：以同一批文件真实 start，并审批。预期子包成功发布 0.0.3，主包被拒绝。
3. **你操作**：恢复主包正确 trust，并告诉助手已恢复。
4. **你操作**：相同文件重试，并审批。预期子包显示 reuse、主包 publish 成功。
5. 再次相同文件 start；均 reuse。助手回读两个包和 special，并保存运行链接。

### 7.4 资产替换检测（可选）

你用新的 `0.0.4` 候选启动 dry run，在审批等待期间按助手提供的步骤准备一份与启动摘要不一致的测试资产，亲自替换后再批准运行。预期发布前摘要失败且 npm 不出现 0.0.4。恢复原始已验收资产后从本地目录重新 start。此演练与身份拒绝分开进行，避免混淆结果。

## 8. 日常纠错和新的候选构建

- 修改 GitHub Release/tag 不会修改已经发布的 npm 版本；npm 同名同版本不能覆盖。
- 网络超时或部分成功，先查看 registry，再用同一批文件 start；不要重新 pack 已验收候选。
- 上传中断留下不完整 Release，删除该测试 Release 后重新 upload，或用新 Release tag。
- 新版本由独立构建 workflow 生成：

```bash
gh workflow run build-candidate.yml --repo qiaojin923/npm-oidc-release-lab --ref main -f version=0.0.2
gh run list --repo qiaojin923/npm-oidc-release-lab --workflow build-candidate.yml --limit 5
```

运行全绿后，以其实际 run ID 下载：

```bash
gh run download RUN_ID --repo qiaojin923/npm-oidc-release-lab --name candidate-0.0.2 --dir downloads/0.0.2
node scripts/check-candidate.mjs downloads/0.0.2/npm-tgz
node scripts/npm-release/release.mjs upload ./downloads/0.0.2/npm-tgz npm-0.0.2-b2
```

`RUN_ID` 必须替换为刚成功的构建编号。本地需要重新生成候选时可用 `node scripts/build-candidate.mjs 0.0.2`；正式演练优先消费 GitHub 构建 artifact，以验证构建与发布的交接。

参考：[npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/)、[GitHub deployment approvals](https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-deployments/reviewing-deployments)。
