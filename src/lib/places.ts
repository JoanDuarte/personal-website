// Places named on the site, each shown in a map card made of four self-hosted
// OpenStreetMap zoom-6 tiles (public/images/map-6-<x>-<y>.png) with a red dot.
export const places = {
  rosario: { label: "Rosario, Santa Fe", lat: -32.9468, lon: -60.6393, maps: "https://www.google.com/maps/place/Rosario,+Santa+Fe,+Argentina" },
  "buenos-aires": { label: "Buenos Aires, Argentina", lat: -34.6037, lon: -58.3816, maps: "https://www.google.com/maps/place/Buenos+Aires,+Argentina" },
  neuquen: { label: "Neuquén, Argentina", lat: -38.9516, lon: -68.0591, maps: "https://www.google.com/maps/place/Neuqu%C3%A9n,+Argentina" },
  "vaca-muerta": { label: "Vaca Muerta, Neuquén", lat: -38.35, lon: -68.79, maps: "https://www.google.com/maps/place/Vaca+Muerta,+Neuqu%C3%A9n,+Argentina" },
  "polo-neuquen": { label: "Polo Científico Tecnológico, Neuquén", lat: -38.9437, lon: -68.0563, maps: "https://www.google.com/maps/place/Polo+Cient%C3%ADfico+Tecnol%C3%B3gico+Neuqu%C3%A9n" },
  monumento: { label: "Monumento a la Bandera, Rosario", lat: -32.9477, lon: -60.6305, maps: "https://www.google.com/maps/place/Monumento+a+la+Bandera,+Rosario,+Santa+Fe,+Argentina" },
} as const;

export type PlaceId = keyof typeof places;

const CARD = { width: 240, height: 140 };
const TILE = 256;
const ZOOM = 6;

// The 2×2 block of tiles around the place, offset so the place sits at the
// center of the card, as one CSS background.
export function mapBackground(id: PlaceId): string {
  const { lat, lon } = places[id];
  const size = TILE * 2 ** ZOOM;
  const x = ((lon + 180) / 360) * size;
  const r = (lat * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * size;
  const x0 = Math.floor(x / TILE) - (x % TILE < TILE / 2 ? 1 : 0);
  const y0 = Math.floor(y / TILE) - (y % TILE < TILE / 2 ? 1 : 0);
  const left = Math.round(CARD.width / 2 - (x - x0 * TILE));
  const top = Math.round(CARD.height / 2 - (y - y0 * TILE));
  return [0, 1]
    .flatMap((dy) => [0, 1].map((dx) => `url("/images/map-${ZOOM}-${x0 + dx}-${y0 + dy}.png") ${left + dx * TILE}px ${top + dy * TILE}px / ${TILE}px no-repeat`))
    .join(", ");
}
