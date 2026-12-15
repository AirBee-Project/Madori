import type { SpatialId } from "@airbee-project/spatial-id/spatial-id";
import type { RGBAColor } from "../color";

export interface VoxelGeometry {
  points: [number, number, number][];
  altitude: number;
  elevation: number;
  /** 描画元の時空間 ID。表示用の文字列や時間の判定はこの ID から求める */
  spatialId: SpatialId;
  color: RGBAColor;
  value?: number | string | boolean;
}
