# 德国城市边界

`germany.geojson` 包含德国巴伐利亚州的纽伦堡市和黑森州的美因河畔法兰克福市。两地均为独立市（Kreisfreie Stadt）。`adcode` 由 `DE-` 和八位德国市镇代码（AGS）组成。

| 城市 | 德国统计部门登记的 AGS | OpenStreetMap 边界 | 登记面积 | 图形面积 |
| --- | --- | --- | ---: | ---: |
| 纽伦堡 Nürnberg | [09564000](https://www.statistikportal.de/de/gemeindeverzeichnis/09564000) | [62780 第 113 版](https://www.openstreetmap.org/relation/62780/history/113) | 186.44 km² | 186.65 km² |
| 法兰克福 Frankfurt am Main | [06412000](https://www.statistikportal.de/de/gemeindeverzeichnis/06412000) | [62400 第 129 版](https://www.openstreetmap.org/relation/62400/history/129) | 248.31 km² | 248.32 km² |

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [Overture Maps Foundation](https://docs.overturemaps.org/attribution/)。边界取自 [Overture Divisions](https://docs.overturemaps.org/guides/divisions/) 2026-12-16.0 的 `division_area`，加工后的数据按 [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。

按联邦州和德文市名筛选独立市边界，用保留拓扑的 Douglas–Peucker 算法简化，容差为 0.00008°。WGS84 坐标按经度、纬度排列，保留五位小数。`center` 是最大面内的标注点。已核验边界有效性、各市中心和标注点均在市界内，并将 WGS84 椭球面积与德国统计部门的市镇名录对照。图形面积与登记面积相差不到 0.12%，仅供足迹展示。
