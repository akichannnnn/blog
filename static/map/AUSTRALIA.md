# 澳大利亚州和领地边界

`australia.geojson` 收录 [ISO 3166-2:AU](https://www.iso.org/obp/ui/#iso:code:3166:AU) 编码的六个州和两个自治领地。昆士兰州代码为 `AU-QLD`。未收录没有独立州级代码的杰维斯湾领地及其他属地。

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [Overture Maps Foundation](https://docs.overturemaps.org/attribution/)。数据来自 [Overture Divisions](https://docs.overturemaps.org/guides/divisions/) 2026-12-16.0，按 [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。

从 `division_area` 中提取澳大利亚的州级陆地边界。用 Shapely 的 `coverage_simplify` 共同简化相邻州界，容差为 0.015°。保留主要离岸岛屿的轮廓，省略小于 0.0008 平方度的碎片。坐标按 WGS84 经度、纬度排列，保留四位小数。`center` 是每个州或领地最大面内的标注位置。

已检查各面有效性、共享边界、首府和标注位置，并确认布里斯班、凯恩斯市区及机场均在昆士兰州内。简化后的边界仅用于展示足迹。
