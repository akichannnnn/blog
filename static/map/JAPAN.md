# 日本行政区边界

「国土数値情報（行政区域データ）」（国土交通省）を加工して作成。

- 原始资料为日本国土交通省 [国土数値情報 N03 行政区域](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html)，基准日为 2026 年 1 月 1 日。原资料注明「測量法に基づく国土地理院長承認（複製）R 7JHf 351」。
- 采用 [ricewin/simplify-japan-geojson](https://github.com/ricewin/simplify-japan-geojson/tree/58c561b557eab3a08ee7aa17b6837bcd789cdf43/GeoJson) 分县文件。该版本已合并 20 个政令指定都市下辖的行政区，保留东京 23 个特别区。
- 原始资料、上述轻量版和本目录的日本边界数据均按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 提供。

`japan.geojson` 包含 47 个都道府县。`japan/01.geojson` 至 `japan/47.geojson` 按都道府县分别存放共 1,741 个市区町村。属性 `adcode` 为保留前导零的两位或五位行政区代码，`name` 为日文名称，`center` 为最大面内的标签位置。坐标按 WGS84 经度、纬度排列。

制作时排除了归属未定地、北方四岛和部分离岸争议岛屿。用 Mapshaper 0.8.24 合并分县数据、修复接缝，按面积和面数用加权 Visvalingam 算法简化共享边界，坐标保留四位小数。按都道府县合并市区町村生成上一级边界，使两级外轮廓一致。地图仅用于足迹展示，细小岛屿及边界细节有省略。

## 埼玉市各区

`japan/wards-11100.geojson` 包含埼玉市（さいたま市）的 10 个行政区。[埼玉市公布的五位代码](https://www.city.saitama.lg.jp/faq/001/006/001/p111293.html)为 `11101` 至 `11110`，其中大宮区为 `11103`。如需标记整座城市，使用 `japan/11.geojson` 中的 `11100`。

区界取自日本国土交通省 [2026 年 N03 埼玉県原始数据](https://nlftp.mlit.go.jp/ksj/gml/data/N03/N03-2026/N03-20260101_11_GML.zip)，按行政区代码合并后提取共享边界，简化并对齐到上面的埼玉市外轮廓。
