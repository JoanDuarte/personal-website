import { type Lang, ui } from "@/lib/i18n";
import { mapBackground, places, type PlaceId } from "@/lib/places";

// A dotted link to Google Maps with a map card on hover or focus.
// Same markup as placeHtml() in src/lib/mentions.ts, which the posts use.
export function Place({ id, lang, children }: { id: PlaceId; lang: Lang; children: React.ReactNode }) {
  const place = places[id];
  return (
    <a className="ul loc" href={place.maps} target="_blank" rel="noreferrer">
      {children}
      <span className="map" aria-hidden="true">
        <span className="m" style={{ background: mapBackground(id) }} />
        <span className="c">
          {place.label}
          <em>{ui[lang].openMaps}</em>
          <small>© OpenStreetMap</small>
        </span>
      </span>
    </a>
  );
}
