import { RangeId, ZoomLevel } from "@airbee-project/spatial-id/spatial-id";
import type { JsonLayerData, JsonSpatialId } from "../../stores/jsonLayerStore";
import {
  JsonFileSchema,
  type JsonIdType,
  type JsonValueType,
} from "../../types/json/jsonSchema";
import { createCategoricalColorScale } from "../color/categorical";
import { createHeatmapColorScale } from "../color/heatmap";

//アップロードされたJSONファイルをJsonLayerData型に変換

/**
 * JSONの 1〜2 要素配列を RangeId が扱う number | [number, number] に変換する。
 * 省いた軸はスキーマどおりその軸の全範囲にする
 */
function toIndexValue(
  arr: number[] | undefined,
  whole: [number, number],
): number | [number, number] {
  if (!arr) return whole;
  return arr.length === 1 ? arr[0] : [arr[0], arr[1]];
}

/** JSON の 1 件を RangeId にする。範囲の上限はライブラリのズームレベルから求める */
function toRangeId(idObj: JsonIdType): RangeId {
  const zoom = ZoomLevel.create(idObj.z);
  const xy: [number, number] = [0, zoom.xyMax()];
  const id = RangeId.create(
    idObj.z,
    toIndexValue(idObj.f, [zoom.fMin(), zoom.fMax()]),
    toIndexValue(idObj.x, xy),
    toIndexValue(idObj.y, xy),
  );
  if (idObj.i === undefined && idObj.t === undefined) return id;
  if (idObj.i === undefined || idObj.t === undefined) {
    throw new Error("i と t は両方指定するか、両方省いてください。");
  }
  return id.timeWith(idObj.i, toIndexValue(idObj.t, [0, 0]));
}

export function jsonToSpatialIds(jsonString: string): JsonLayerData {
  const parsed = JSON.parse(jsonString);
  const validated = JsonFileSchema.parse(parsed);

  if (validated.data.length === 0) {
    throw new Error("JSONの data 配列が空です。");
  }

  // 1つ目のデータのみ使用
  const firstData = validated.data[0];
  const numericValues = firstData.value.filter(
    (v): v is number => typeof v === "number",
  );
  const heatmapScale = createHeatmapColorScale(numericValues);
  const categoricalScale = createCategoricalColorScale(firstData.value);
  // 数値以外が 1 つでも混ざると大小関係で色を決められないため、値ごとの色分けにする
  const colorScale = (value: JsonValueType) =>
    numericValues.length === firstData.value.length && typeof value === "number"
      ? heatmapScale(value)
      : categoricalScale(value);

  const jsonSpatialIds: JsonSpatialId[] = firstData.ids.map((idObj) => {
    const id = toRangeId(idObj);

    if (idObj.ref < 0 || idObj.ref >= firstData.value.length) {
      throw new Error(
        `参照ID (ref: ${idObj.ref}) が values 配列の範囲外です。`,
      );
    }
    const refValue = firstData.value[idObj.ref];
    const color = colorScale(refValue);

    return {
      id,
      ref: idObj.ref,
      value: refValue,
      color,
    };
  });

  return {
    meta: validated.meta,
    name: firstData.name,
    values: firstData.value,
    ids: jsonSpatialIds,
  };
}
