import rawStates from "./indiaStatePaths.json";

export interface IndiaStatePath {
  id: string;
  name: string;
  path: string;
  centroid: [number, number];
}

export const INDIA_STATE_PATHS: IndiaStatePath[] = rawStates as IndiaStatePath[];

/**
 * Projects (lon, lat) to the SVG viewBox coordinates [0..1000, 0..1100]
 */
export function projectGeoToSvg(lon: number, lat: number, width = 1000, height = 1100): [number, number] {
  const minLon = 68.0, maxLon = 97.8;
  const latRad = (lat * Math.PI) / 180;
  const mercN = Math.log(Math.tan(Math.PI / 4 + latRad / 2));
  const minLatRad = (6.5 * Math.PI) / 180;
  const maxLatRad = (37.5 * Math.PI) / 180;
  const minMerc = Math.log(Math.tan(Math.PI / 4 + minLatRad / 2));
  const maxMerc = Math.log(Math.tan(Math.PI / 4 + maxLatRad / 2));

  const x = ((lon - minLon) / (maxLon - minLon)) * (width - 120) + 60;
  const y = height - 60 - ((mercN - minMerc) / (maxMerc - minMerc)) * (height - 120);
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
}
