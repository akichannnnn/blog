# 中国行政区边界

`provinces.geojson` 包含 34 个省级区域。各省的下一级边界以省级代码命名。例如，在 `cities/220000.geojson` 中搜索「长春市」即可找到代码 `220100`。北京、天津、上海、重庆直接使用六位省级代码。

每个区域的 `properties` 包含中文名称 `name`、六位字符串 `adcode` 和标注位置 `center`。标注位置选在最大面内部，按 WGS84 经度、纬度排列。省界、市界来自不同比例尺的资料，局部可能有偏差。边界经过简化，仅用于足迹展示。

## 省级数据

[自然地球 Natural Earth 1:10m Admin 1，5.1.1 版](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/) 属于[公有领域](https://www.naturalearthdata.com/about/terms-of-use/)。按省级区域合并多边形，共同简化相邻区域的边界，在港澳及广东海岸保留更多细节。

## 市级数据

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [Overture Maps Foundation](https://docs.overturemaps.org/attribution/)。`cities/*.geojson` 由 [Overture Divisions](https://docs.overturemaps.org/guides/divisions/) 2026-12-16.0 的 `division_area` 加工而来，按 [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。提取标记为陆地的行政区面，按中文地名匹配编码，修复共享边和重叠，再用 Shapely 的 `coverage_simplify` 简化相邻多边形。

- 大陆 27 个省、自治区共收录 333 个地级行政区和 32 个省、自治区直辖的县级行政区。雄安新区所在三县按区划代码并入保定市。省级和大陆地市代码采用 [yescallop/areacodes 的 2025 年数据](https://github.com/yescallop/areacodes/blob/master/data/2025.txt)，按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 提供。
- `cities/710000.geojson`、`cities/810000.geojson`、`cities/820000.geojson` 分别收录台湾地区 22 个县市、香港 18 个区、澳门 8 个区域。这些区域在项目中使用 [@vant/area-data 2.2.0](https://www.npmjs.com/package/@vant/area-data/v/2.2.0) 的扩展代码，例如台北市 `710100`、中西区 `810101`、花地玛堂区 `820102`。这些扩展代码供本地图检索使用。

## @vant/area-data 许可

MIT License

Copyright (c) Youzan
Copyright (c) Chen Jiahan and other contributors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
