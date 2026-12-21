# blog

Hugo 静态博客，部署在 GitHub Pages。

## D2 图表

构建环境需要 Bun 和 [D2 CLI](https://d2lang.com/tour/install/)（macOS 可用 `brew install d2`）。在文章中写一个 `d2` 代码块，`alt` 可省略。代码块内不能导入本地文件。

```d2 {alt="浏览器通过服务器访问数据库"}
direction: right
浏览器 -> 服务器 -> 数据库
```

`bun run dev` 会在保存文章时更新图表，`bun run build --minify` 会在构建前生成 SVG。两个命令也会自动补齐文章封面。

如需保留原有封面和文章内容，可单独生成图表后运行 Hugo。

```bash
bun run diagrams
hugo --minify
```

## 关于页的足迹与航路

[关于页](content/about/index.md) 通过 `{{< footprints >}}` 嵌入地图。修改 [data/footprints.yaml](data/footprints.yaml) 后随博客构建发布。访客只浏览，配置中展示的地名、航路和坐标均公开。

- `places` 按 `code` 匹配边界，`name` 可覆盖显示名称。状态 `status` 可填「居住过」「旅游过」「路过」或「正在居住」。用 `airport` 代替 `code` 时只在机场坐标处放一个点。悬停显示地名，触屏可点按查看。
- 国家和地区使用两位字母代码。中国支持省级和地级区域，直辖市用省级代码。日本支持都道府县和市区町村，埼玉市还可细分到区。另有[澳大利亚州界](static/map/AUSTRALIA.md)和[德国两座城市的市界](static/map/GERMANY.md)。市、区边界按需加载。
- `routes` 每行填一对 IATA 机场三字码，如 `- [CGQ, NRT]`。往返只写一次。机场坐标来自 [OurAirports](static/map/WORLD.md)，可用 `airports` 补充或覆盖。坐标均为 `[经度, 纬度]`。弧线示意机场间的大圆路径，高度经过夸张处理。
- `globe` 设置航路和跨洲足迹的地球初始朝向。访客可以拖动、双指缩放，或用 Ctrl / ⌘ 加滚轮缩放。地球使用本地 NASA Blue Marble 合成影像，放大时叠加 NASA GIBS 瓦片。浏览器需要支持 WebGL 2。

在项目根目录按地名、代码前缀查区域，或不带参数列出全部区域。日本地名使用日文写法。

```bash
bun run scripts/map-regions.ts 长春 茨城 水戸
bun test tests/map.test.js
```
