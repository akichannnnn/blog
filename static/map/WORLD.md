# 世界底图、水系与机场

底图来自 [Natural Earth 的矢量数据](https://github.com/nvkelso/natural-earth-vector/tree/ca96624a56bd078437bca8184e78163e5039ad19/geojson)。原始数据属于[公有领域](https://www.naturalearthdata.com/about/terms-of-use/)，允许修改和再分发。两个 GeoJSON 文件均使用 WGS84，经度在前，纬度在后，外环逆时针。

## 国家和地区

`world.geojson` 以 [Admin 0 – Countries](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/) v5.1.1 的 1:50,000,000 版本为基础，保留 242 个面要素。采用原数据的默认边界表示，仅用于旅行足迹展示。每个要素都包含以下属性。

- `name` 来自 `NAME_ZH`，部分地名采用中文简称。
- `center` 来自 `LABEL_X` 和 `LABEL_Y`。若标注点落在面外，改用最大子面内的点。
- `rank` 保留原始 `LABELRANK`，数值越小，标注优先级越高。

另有 237 个要素带有 `adcode`，采用原数据的两位字母代码 `ISO_A2_EH`。没有两位代码的要素与单列但共用澳大利亚代码的附属区域不重复赋码。

使用 Shapely 的 `coverage_simplify` 一并简化相邻面，容差为 0.026°，坐标保留三位小数。中国、日本、蒙古、朝鲜和韩国的轮廓，俄罗斯远东太平洋沿岸及邻近岛屿改用同版本 1:10,000,000 数据，保留四位小数。相邻面共用替换后的边界。用 GEOS 检查了面几何、共享边界及标注点位置。

## 河流和湖泊

`water.geojson` 使用 1:10,000,000 [河流与湖泊中心线](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/)及[湖泊与水库](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-lakes/) v5.0.0。保留 `scalerank ≤ 6` 的水系，以及与东经 107° 至 156°、北纬 20° 至 57° 相交的全部水系，包括黑龙江、松花江、乌苏里江、图们江和兴凯湖。

东亚范围内采用 0.009° 简化容差，其余部分采用 0.05°，坐标保留三位小数。河流在交点处分段后合并为一个 `MultiLineString`，湖泊合并为一个 `MultiPolygon`。先画线再填充湖面，即可遮盖湖面下的连接线。

## 机场

`airports.json` 取自 [OurAirports 的 airports.csv](https://github.com/davidmegginson/ourairports-data/blob/f197478cd89b8b81005f61ebaf4dd42b5d9a8a49/airports.csv)（2026 年 12 月 20 日）。OurAirports 将数据发布到[公有领域](https://ourairports.com/data/)，不保证信息实时准确。

文件以 IATA 三字码为键，值为 `[经度, 纬度]`，坐标最多保留六位小数。保留 `large_airport`、`medium_airport` 和 `small_airport` 三类中具有三个大写英文字母代码的记录，并剔除名称中标有已关闭或在建的机场，共 8,791 条。收录的机场不一定有定期客运航班。

## 航路地球

本地影像 `blue-marble.jpg` 来自 NASA Earth Observatory 的 [Blue Marble Next Generation，含地形和海底地形](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x5400x2700.jpg)，为 2004 年 7 月的全球合成影像。放大时使用 [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/) 的 BlueMarble_ShadedRelief_Bathymetry 图层。

地图引擎为 [MapLibre GL JS 6.23.0](https://github.com/maplibre/maplibre-gl-js/releases/tag/v6.23.0)，使用 npm 包的 dist 文件，许可见 [vendor/LICENSE.txt](vendor/LICENSE.txt)。
