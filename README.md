# Hachile Bench

<div align="center"><img alt="Tests: Node" src="https://img.shields.io/badge/tests-node%20test-blue"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-green"><img alt="Version: 1.1.0" src="https://img.shields.io/badge/version-1.1.0-lightgrey"><img alt="Language: JavaScript" src="https://img.shields.io/badge/language-JavaScript-orange"></div>

[打开排行榜](https://bench.hachile.org/) / [对比模型](https://bench.hachile.org/#compare) / [中文自测](https://bench.hachile.org/#lab) / [评测说明](https://bench.hachile.org/#method)

## 目录

- [介绍](#介绍)
- [本地预览](#本地预览)
- [使用](#使用)
- [数据与评分](#数据与评分)
- [参与贡献](#参与贡献)
- [许可证](#许可证)

## 介绍

Hachile Bench 用八种语言展示大语言模型在推理、编程、智能体、数据分析、研究、浏览器和设计任务中的得分。可以按自己的使用习惯调整七项权重，也可以给不同模型发同一语言的题组，在浏览器里比较结果。

榜单采用 [LiveBench 2.0](https://livebench.ai/) 的 2026-11-06 版数据，共 17 家机构、47 个模型。本站使用固定快照，数据随仓库更新。

使用右上角的语言菜单切换界面。手机上可点击地球图标。切换时保留当前页面、已选模型和自定义权重。各语言版本有独立入口。

[简体中文](https://bench.hachile.org/) / [繁體中文](https://bench.hachile.org/fz/) / [English](https://bench.hachile.org/en/) / [日本語](https://bench.hachile.org/ja/) / [한국어](https://bench.hachile.org/ko/) / [Deutsch](https://bench.hachile.org/de/) / [Français](https://bench.hachile.org/fr/) / [Italiano](https://bench.hachile.org/it/)

## 本地预览

在项目根目录用 Python 3 启动静态文件服务。

```sh
python -m http.server 8000 --bind 127.0.0.1
```

访问 [http://127.0.0.1:8000/](http://127.0.0.1:8000/)。页面以域名根目录为起点加载 ES 模块和 JSON，直接双击 HTML 无法正常加载榜单。生产环境通过 GitHub Pages 发布 `main` 分支根目录，域名写在 `CNAME` 中。

普通预览支持访客收藏。要联调登录和同步，先在 `http://localhost:18787` 启动 [UniGun Portal](https://github.com/GPDdev/unigun.hachile.org) 的本地服务，再在本站根目录运行 `python -m http.server 18802 --bind 127.0.0.1`，打开 [http://localhost:18802/#stars](http://localhost:18802/#stars)。

使用 Node.js 22 或更新版本生成静态入口并执行测试。修改 `src/shell.html`、`src/languages.js` 或 `locales/` 中的语言文件后，运行下面两条命令并提交更新后的 HTML。生成、运行和测试均无需安装 npm 依赖。

```sh
npm run build
npm test
```

## 使用

- **模型榜单**　按 `/` 搜索模型或机构。可筛选开放权重模型、选择机构或标星收藏。点击列名切换排序，手机上使用表格上方的排序菜单。筛选保留全榜名次，CSV 导出包含匹配的全部分页。
- **[我的收藏](https://bench.hachile.org/#stars)**　点模型旁的星标收藏。访客收藏仅保存在当前浏览器。使用 [UniGun](https://unigun.hachile.org/) 登录后，跨设备同步收藏的模型编号。点“导入本机收藏”可将访客收藏合并到账号。退出本站后恢复原来的访客收藏。
- **模型对比**　在榜单点加号选择 2 到 4 个模型。雷达图和明细表使用同一组分数。复制的链接包含模型标识和自定义权重。
- **评测实验室**　复制 Hachile-12 v1 的全部题目，发到待测模型的新对话。输入模型名称并粘贴返回的 12 项 JSON 数组，查看得分和逐题解析。评分器只解析答案，不执行返回内容。
- **本地记录**　主题、访客收藏和各语言最近 30 次自测记录保存在浏览器中。可逐条删除自测记录。清除站点数据会移除这些本地偏好和记录。实验室不接收 API 密钥，自测记录和回答不会上传到 UniGun 或排行榜。

## 数据与评分

[榜单文件](data/livebench.json) 于 2026-12-13 整理自 [LiveBench 公开成绩](https://livebench.ai/data/20261106/table.csv)、[权重](https://livebench.ai/data/20261106/categories.json)及[评测注释](https://livebench.ai/data/20261106/notes.json)。本站将数据整理为 JSON，补充了多语言类别说明和按需重新加权的功能。

- 默认使用来源公布的综合分和同分顺序。智能体权重为 2，编程和设计各为 1.5，其余各为 1。
- 自定义分为各项分数与相应权重的乘积之和除以有效权重之和。零分有效，权重设为零可排除该项。至少要保留一个正权重。
- 自测题覆盖逻辑推理、数据计算、代码理解和指令遵循。去除首尾空白后按标准答案逐题比对，按正确率折算为百分制。各语言的题面和部分答案有所不同，成绩按语言保存，仅供同题比较，独立于公开榜单。

## 参与贡献

请通过 [Issues](https://github.com/GPDdev/bench.hachile.org/issues) 提交问题，标明评测版本、模型全名、对应分项和复现步骤。数据更正请附公开来源。

更新快照时保留来源、版本日期和权重，逐项核对成绩与排序，并更新 `test/bench.test.js` 的快照断言。调整 `src/questions.js` 的答案或评分规则时需更新题组版本，避免混淆新旧成绩。提交前运行测试，并检查手机和桌面的四个页面。

## 许可证

本站原创代码和题组使用 [MIT 许可证](LICENSE)。LiveBench 成绩沿用[数据来源的许可说明](https://github.com/LiveBench/LiveBench#license)，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 署名使用。

第三方资源分别见 [Inter 字体](licenses/inter.txt)、[Lucide 图标](licenses/lucide.txt)和 [Lobe Icons](licenses/lobe-icons.txt)。各产品名称及标识归相应权利人所有。
