// Shareable links: where you're standing, when, which way you're looking and
// what you've picked out, kept in the URL fragment so a friend can open exactly
// what you saw. Layer toggles stay out: those are each viewer's own preferences.
//
//   #body=earth&lat=59.91&lon=10.75&tz=Europe/Oslo&t=2026-12-04T19:22:12Z
//    &az=180.0&alt=20.0&fov=80.0&sel=star:Sirius
//
// Risen up above the Earth, it also says how high (`up`, km) and when you took
// off (`from`): that fixes where above the Earth you are, and the frame you float
// still in against the stars. Up there the view can be turned on its side too
// (`roll`, degrees), as there's no up or down in space. Once you've turned the
// Earth by hand, you're over somewhere else: `over` (lat,lon, as it was at the
// take-off moment) and `spin` (degrees the view has turned about straight down).
//
// `body` is the world you’re standing on (earth, moon, mercury, venus, mars, phobos, deimos, jupiter, io, europa, ganymede, callisto, saturn, mimas, enceladus, tethys, dione, rhea, titan, iapetus, uranus, miranda, ariel, umbriel, titania, oberon, neptune, triton, pluto, charon or sun), so
// lat/lon mean the same thing on any of them. There they're its own; `home` (lat,lon) is your
// place on the Earth, whose time zone (`tz`) the clock keeps, and where going
// back to the Earth takes you. Up above the Moon or Mercury, `up`, `from`, `over` and `spin` work as above the
// Earth. Riding a spacecraft (`ride`, its id: iss, tiangong, hubble, jwst), the
// view turns with it (see ride.js), so the moment alone says where you are and how
// your frame is turned: `up` and `from` are left out. Unknown keys are ignored, so links stay
// readable by older and newer versions alike. While the clock follows real
// time, `t` is left out, so the link opens on the moment it's followed.

export const DEFAULT_BODY = "earth";

const num = (v) => (v == null || v === "" || !Number.isFinite(+v) ? null : +v);

/** Parse a location.hash into whatever parts it has (all optional), or null if it's not a link. */
export function readLink(hash) {
  const p = new URLSearchParams(hash.replace(/^#/, ""));
  const link = {};
  link.body = p.get("body")?.toLowerCase() || null;

  const lat = num(p.get("lat"));
  const lon = num(p.get("lon"));
  if (lat != null && lon != null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
    link.place = { lat, lon, tz: p.get("tz") || "" };
  }

  const [hlat, hlon] = (p.get("home") ?? "").split(",").map(num);
  if (hlat != null && hlon != null && Math.abs(hlat) <= 90 && Math.abs(hlon) <= 180) {
    link.home = { lat: hlat, lon: hlon, tz: p.get("tz") || "" };
  }

  const t = p.get("t");
  if (t) {
    const ms = Date.parse(t);
    if (Number.isFinite(ms)) link.time = ms;
  }

  const az = num(p.get("az"));
  const alt = num(p.get("alt"));
  const fov = num(p.get("fov"));
  if (az != null || alt != null || fov != null) {
    link.view = {};
    if (az != null) link.view.az = az;
    if (alt != null) link.view.alt = Math.max(-90, Math.min(90, alt));
    if (fov != null) link.view.fov = fov;
  }

  const up = num(p.get("up"));
  const from = Date.parse(p.get("from") ?? "");
  if (up > 0 && Number.isFinite(from)) {
    link.up = { km: up, from };
    const [olat, olon] = (p.get("over") ?? "").split(",").map(num);
    if (olat != null && olon != null && Math.abs(olat) <= 90 && Math.abs(olon) <= 180) {
      link.up.over = { lat: olat, lon: olon };
      link.up.spin = num(p.get("spin")) ?? 0;
    }
  }
  const ride = p.get("ride")?.toLowerCase();
  if (ride && /^[a-z0-9-]+$/.test(ride)) link.ride = ride;
  const roll = num(p.get("roll"));
  if (roll != null && link.view) link.view.roll = roll;

  const sel = p.get("sel");
  if (sel) {
    const i = sel.indexOf(":");
    link.selection = i < 0 ? { type: sel } : { type: sel.slice(0, i), id: sel.slice(i + 1) };
  }

  return Object.keys(link).length > 1 || link.body ? link : null;
}

/** A number to `places` decimals, without trailing zeros: 59.91, not 59.91000. */
const decimals = (x, places) => String(Number(x.toFixed(places)));

const isoSeconds = (ms) => new Date(Math.round(ms / 1000) * 1000).toISOString().replace(".000Z", "Z");

/** Build the fragment (without '#') for the current state. */
export function writeLink({ body = DEFAULT_BODY, place, home, time, view, selection, up, ride }) {
  const p = new URLSearchParams();
  p.set("body", body);
  if (place) {
    // To about a metre, so the link shows exactly what you saw: the same hills and
    // names, even standing on a summit.
    p.set("lat", decimals(place.lat, 5));
    p.set("lon", decimals(place.lon, 5));
    if (place.tz) p.set("tz", place.tz);
  }
  if (home) {
    p.set("home", `${decimals(home.lat, 4)},${decimals(home.lon, 4)}`);
    if (home.tz) p.set("tz", home.tz);
  }
  if (time != null) p.set("t", isoSeconds(time));
  if (view) {
    // Precise enough to land on what you were looking at, even zoomed right in.
    const places = view.fov < 1 ? 4 : view.fov < 10 ? 2 : 1;
    p.set("az", view.az.toFixed(places));
    p.set("alt", view.alt.toFixed(places));
    p.set("fov", view.fov < 10 ? view.fov.toFixed(2) : view.fov.toFixed(1));
    if ((up || ride) && Math.abs(view.roll ?? 0) >= 0.05) p.set("roll", view.roll.toFixed(1));
  }
  if (up) {
    p.set("up", String(Math.round(up.km * 10) / 10));
    p.set("from", isoSeconds(up.from));
    if (up.over) {
      p.set("over", `${up.over.lat.toFixed(2)},${up.over.lon.toFixed(2)}`);
      p.set("spin", (up.spin ?? 0).toFixed(1));
    }
  }
  if (ride) p.set("ride", ride);
  if (selection) p.set("sel", selection.id != null ? `${selection.type}:${selection.id}` : selection.type);
  // Slashes, colons and commas read fine in a fragment; keep them unescaped.
  return p.toString().replace(/%2F/gi, "/").replace(/%3A/gi, ":").replace(/%2C/gi, ",");
}
