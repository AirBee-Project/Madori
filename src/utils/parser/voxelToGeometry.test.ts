import { RangeId } from "@airbee-project/spatial-id/spatial-id";
import { describe, expect, it } from "vitest";
import type { RGBAColor } from "../../types/geometry/color";
import {
  spatialIdGroupToGeometries,
  splitForDrawing,
  voxelToGeometry,
} from "./voxelToGeometry";

const color: RGBAColor = { r: 0, g: 128, b: 255, a: 255 };

describe("splitForDrawing", () => {
  it("範囲のまま 1 つにする", () => {
    const ids = splitForDrawing(RangeId.create(10, [1, 2], [100, 101], 200));
    expect(ids.map(String)).toEqual(["10/1:2/100:101/200"]);
  });

  it("経度 180 度をまたぐ x は 2 つに分ける", () => {
    const ids = splitForDrawing(RangeId.create(3, 0, [6, 1], 2));
    expect(ids.map(String)).toEqual(["3/0/6:7/2", "3/0/0:1/2"]);
  });

  it("rangeMode でなければ 1 ボクセルずつにする", () => {
    const ids = splitForDrawing(
      RangeId.create(3, 0, [7, 0], [1, 2]).timeWith(60, [5, 6]),
      false,
    );
    expect(ids).toHaveLength(8);
    expect(ids[0]?.toString()).toBe("3/0/7/1_60/5");
  });
});

describe("voxelToGeometry", () => {
  it("1 ボクセルの座標と時間", () => {
    const geom = voxelToGeometry(
      RangeId.create(10, 5, 100, 200).timeWith(60, 100),
      color,
    );
    expect(geom.points[1][0]).toBeCloseTo(-144.84375, 5);
    expect(geom.points[0][0]).toBeCloseTo(-144.4921875, 5);
    expect(geom.altitude).toBe(163840);
    expect(geom.elevation).toBe(32768);
    expect(geom.spatialId.toString()).toBe("10/5/100/200_60/100");
    expect(geom.spatialId.secondsRange()).toEqual([6000, 6060]);
  });

  it("範囲は全体の外側を囲む", () => {
    const geom = voxelToGeometry(
      RangeId.create(10, [1, 2], [100, 101], [200, 201]),
      color,
    );
    expect(geom.points[1][0]).toBeCloseTo(-144.84375, 5);
    expect(geom.points[0][0]).toBeCloseTo(-144.140625, 5);
    expect(geom.altitude).toBe(32768);
    expect(geom.elevation).toBe(65536);
    expect(geom.spatialId.timeIsWhole()).toBe(true);
  });
});

describe("spatialIdGroupToGeometries", () => {
  it("キャッシュを使っても色はグループの色になる", () => {
    const spatialIds = [RangeId.create(10, 5, 100, 200)];
    const first = spatialIdGroupToGeometries({ id: "a", color, spatialIds });
    const red = { r: 255, g: 0, b: 0, a: 128 };
    const second = spatialIdGroupToGeometries({
      id: "b",
      color: red,
      spatialIds,
    });
    expect(first[0]?.spatialId.toString()).toBe("10/5/100/200");
    expect(second[0]?.color).toEqual(red);
    expect(second[0]?.points).toEqual(first[0]?.points);
  });
});
