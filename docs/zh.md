<div align="center">

# <img src="mark.png" alt="" width="32" height="32" align="absmiddle"> Snipraft

**把截图拼成网页草图，让编程助手看懂每个区域该怎么改。**

[**在线体验 →**](https://zwenpeng.github.io/snipraft/)&nbsp;·&nbsp;[下载离线版](https://github.com/Zwenpeng/snipraft/releases/latest/download/snipraft.html) &emsp; [示例交付包](https://github.com/Zwenpeng/snipraft/releases/download/v1.0.0/example.zip)&nbsp;·&nbsp;[English](../README.md)

[![构建和浏览器测试](https://github.com/Zwenpeng/snipraft/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Zwenpeng/snipraft/actions/workflows/ci.yml)
[![最新版本](https://img.shields.io/github/v/release/Zwenpeng/snipraft?color=6741dd)](https://github.com/Zwenpeng/snipraft/releases/latest)
[![MIT 许可证](https://img.shields.io/badge/license-MIT-6741dd)](../LICENSE)

[![从三张截图分别裁出导航、首屏和功能卡片，拼成一张合成器商店页面](hero-zh.webp)](https://zwenpeng.github.io/snipraft/)

</div>

从第一张图保留导航，给第二张图的首屏换个按钮，再参考第三张图的卡片布局。Snipraft 把草图、裁图、坐标和每一块的修改说明打包成 ZIP，方便你交给编程助手。

## 三分钟体验

[打开在线演示](https://zwenpeng.github.io/snipraft/)，或用桌面浏览器打开下载的 `snipraft.html`，点右上角「中文」。无需账号和模型密钥。已安装 Node.js 22 或更高版本的用户也可运行下面的命令，再打开终端显示的地址。

```sh
npx --yes https://github.com/Zwenpeng/snipraft/releases/download/v1.0.0/snipraft-1.0.0.tgz
```

1. 先试内置的合成器商店。选中第 02 层，把意图设为「调整」，点击色块把颜色值加入要求，写下「保留大标题，主按钮改成试听，点击后打开可演奏的合成器」。
2. 点「交付给 AI → 下载 ZIP」，解压到你的开发项目中的 `design/` 目录。
3. 给能读取项目文件的编程助手发送下面这段话。

> 先读 design/BRIEF.md 和 design/layout.json，再看 layout.png、map.png 和编号裁图。请用项目现有组件实现这个页面，按各区域的说明处理。保留锁定导航，在手机上把三列卡片改成单列。完成后验证桌面和手机宽度，并测试试听按钮。

工具负责准备设计资料，由编程助手生成代码。软件不会主动连接模型或发送文件。

![Snipraft 中文工作台，左侧为参考图，右侧为选中区域的设计意图和颜色](editor-zh.png)

## 制作自己的页面

从「工程 → 新建空白画布」开始，拖入、粘贴或导入 PNG、JPEG、WebP 截图。多图导入后点击左侧缩略图。拖出裁剪框，也可直接输入坐标。放入画布后，拖动图层自动对齐，按住 Alt 取消吸附。拖动背景平移，滚轮缩放，F 适配画布。点击上方尺寸调整画板。

| 操作 | 用途 |
| --- | --- |
| 保留 | 沿用这一块的内容与视觉样式 |
| 参考 | 借用布局、配色或风格，按实际项目调整 |
| 调整 | 按说明修改这个区域 |
| 移除 | 指示 AI 在最终页面省略这块，原图仍留在交付包 |
| 锁定 | 防止编辑时误改，同时把位置约束写入说明 |

右侧可以取色、重裁、按原始比例铺满宽度、复制或删除图层。方向键微调 1 像素，Shift 加方向键移动 10 像素。Ctrl 或 Cmd 加 Z 撤销，加 Shift 重做。手机界面通过底部切换参考图、画布和图层，精细排版建议用桌面浏览器。

## 工程和交付包的区别

- **保存工程** 下载 `.snipraft.json`，包含所有完整原图。下次从「工程 → 打开工程」继续。页面不会自动保存。
- **交付给 AI** 生成 `BRIEF.md`、`layout.json`、`layout.png`、`map.png` 和各层裁图。[查看示例编号图](map.png)。图层从底到顶编号，星号表示已锁定。
- 分享前检查每一张裁图和说明。被遮住的图层、标记为移除的区域也会导出。需要彻底去掉某个图层时请用垃圾桶按钮。仅分享你有权提供的素材。

单工程有一张固定尺寸画板，最多 40 张参考图、100 个图层。单图上限为 24 MB、2400 万像素，任意边不超过 16384 像素，解码后 PNG 不超过 30 MB。大图导出取决于浏览器可用内存。完整限制和开发步骤见 [README](../README.md)。
