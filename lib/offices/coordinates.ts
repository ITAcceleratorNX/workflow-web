/** Широта и долгота БЦ, как они набраны в форме. По ним «Определить ближайший офис» находит БЦ рядом с человеком. */
export type OfficeCoordinatesInput = { lat: string; lon: string };

const COORDINATE_LIMITS = { lat: { label: "Широта", max: 90 }, lon: { label: "Долгота", max: 180 } } as const;

/** Одна координата из поля; пусто — null. */
export function parseCoordinate(field: keyof OfficeCoordinatesInput, text: string): { ok: true; value: number | null } | { ok: false; error: string } {
  const t = text.trim().replace(",", ".");
  if (t === "") return { ok: true, value: null };
  const { label, max } = COORDINATE_LIMITS[field];
  const n = Number(t);
  if (!Number.isFinite(n) || Math.abs(n) > max) return { ok: false, error: `${label} — число от −${max} до ${max}` };
  return { ok: true, value: n };
}

/**
 * «43.214868, 76.872067» — так точку копируют Google Maps и 2ГИС: широта и долгота одной строкой.
 * Оба числа с точкой: «43,2» в одном поле — это десятичная запятая, а не пара.
 */
export function splitCoordinatesPair(text: string): OfficeCoordinatesInput | null {
  const m = /^\s*(-?\d{1,3}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)\s*$/.exec(text);
  return m ? { lat: m[1], lon: m[2] } : null;
}

/** Набранная точка на карте: по ссылке проверяют, что это здание БЦ. null — точки пока нет. */
export function pointOnMap(input: OfficeCoordinatesInput): string | null {
  const [lat, lon] = [parseCoordinate("lat", input.lat), parseCoordinate("lon", input.lon)];
  if (!lat.ok || !lon.ok || lat.value === null || lon.value === null) return null;
  return `https://www.google.com/maps/search/?api=1&query=${lat.value},${lon.value}`;
}
