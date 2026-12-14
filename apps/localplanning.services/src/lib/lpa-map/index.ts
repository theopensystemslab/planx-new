import { hasListedServices, type LPA } from "@lib/lpa-api";

// One representative point per current local planning authority, inside its
// boundary (pole of inaccessibility), flagged if it's in Greater London.
// Derived from https://www.planning.data.gov.uk/dataset/local-planning-authority (OGL v3)
import lpaPoints from "./lpa-points.json";
// England and London outlines, simplified. Derived from ONS Countries and
// Regions (December 2023, BUC) boundaries (OGL v3)
import rawOutline from "./outline.geojson?raw";
import { TEAM_AREAS } from "./teamAreas";

type Position = [number, number];
type Ring = Position[];

interface OutlineFeature {
  properties: { name: "England" | "London" };
  geometry:
    | { type: "Polygon"; coordinates: Ring[] }
    | { type: "MultiPolygon"; coordinates: Ring[][] };
}

interface LpaPoint {
  reference: string;
  name: string;
  point: number[];
  london: boolean;
}

export type MarkerStatus = "live" | "comingSoon";

export interface MapMarker {
  slug: string;
  name: string;
  status: MarkerStatus;
  /** Position as a percentage of the map's width and height */
  x: number;
  y: number;
}

export interface LpaMap {
  width: number;
  height: number;
  englandPath: string;
  /** London's outline on the main map */
  londonPath: string;
  /** London's outline, enlarged, in the inset */
  insetPath: string;
  /** Dashed line from London to the inset */
  connector: { x1: number; y1: number; x2: number; y2: number };
  markers: MapMarker[];
  /** Live marker diameter as a percentage of the map's width */
  markerSize: number;
}

/** Width of England in SVG units; the inset extends the canvas beyond this */
const MAIN_WIDTH = 1000;
/** Inset width as a proportion of England's width */
const INSET_WIDTH = 0.5;
/** Gap between England's east coast and the inset */
const INSET_GAP = 0.01;
/**
 * How far the inset sits above London, as a proportion of England's width,
 * so the connecting line rises gently towards it (~7°, as in the original design)
 */
const INSET_RISE = 0.025;

// Equirectangular projection, scaled for England's mid-latitude. Over an area
// this size it's visually indistinguishable from British National Grid.
const X_SCALE = Math.cos((52.5 * Math.PI) / 180);
const project = ([lon, lat]: Position): Position => [lon * X_SCALE, -lat];

const polygonsOf = ({ geometry }: OutlineFeature): Ring[][] =>
  geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;

const boundsOf = (points: Position[]) => {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  };
};

const mean = (values: number[]) =>
  values.reduce((sum, v) => sum + v, 0) / values.length;

/**
 * Minimum distance between marker centres, in SVG units. At typical sizes
 * England's 1000 units render at ~300-350px, so this is roughly a marker's
 * width plus a little space.
 */
const MIN_MARKER_DISTANCE = 55;
/** Markers scale with the map, keeping a small gap within MIN_MARKER_DISTANCE */
const MARKER_SIZE = MIN_MARKER_DISTANCE * 0.85;

/**
 * Nudge markers apart so neighbouring councils (e.g. Newcastle and Gateshead)
 * don't sit on top of each other. Moves are as small as possible: each
 * overlapping pair is pushed apart along the line between them.
 */
const spreadMarkers = (markers: { x: number; y: number }[]) => {
  for (let iteration = 0; iteration < 50; iteration++) {
    let moved = false;
    for (const [i, a] of markers.entries()) {
      for (const b of markers.slice(i + 1)) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy);
        if (distance >= MIN_MARKER_DISTANCE) continue;
        // Coincident points: separate horizontally
        const [ux, uy] = distance ? [dx / distance, dy / distance] : [1, 0];
        const push = (MIN_MARKER_DISTANCE - distance) / 2;
        a.x -= ux * push;
        a.y -= uy * push;
        b.x += ux * push;
        b.y += uy * push;
        moved = true;
      }
    }
    if (!moved) return;
  }
};

/** Compact SVG path from rings, using integer coordinates and relative moves */
const toPath = (rings: Ring[], transform: (p: Position) => Position) =>
  rings
    .map((ring) => {
      const points = ring.map((p) => {
        const [x, y] = transform(project(p));
        return [Math.round(x), Math.round(y)] as const;
      });
      const [start, ...rest] = points;
      if (!start) return "";
      let [prevX, prevY] = start;
      let d = `M${prevX} ${prevY}l`;
      for (const [x, y] of rest) {
        const [dx, dy] = [x - prevX, y - prevY];
        if (dx === 0 && dy === 0) continue;
        d += `${dx} ${dy} `;
        [prevX, prevY] = [x, y];
      }
      return `${d.trimEnd()}z`;
    })
    .join("");

/**
 * Build the homepage map: England's outline with a London inset, and a marker
 * for each PlanX LPA. Runs at build time only; the output is plain SVG/HTML.
 */
export function buildLpaMap(lpas: LPA[]): LpaMap {
  const { features } = JSON.parse(rawOutline) as {
    features: OutlineFeature[];
  };
  const england = features.find((f) => f.properties.name === "England");
  const london = features.find((f) => f.properties.name === "London");
  if (!england || !london) throw new Error("[lpa-map] Missing outline data");

  const englandRings = polygonsOf(england).flat();
  const londonRings = polygonsOf(london).flat();

  // Main map: England, scaled to MAIN_WIDTH
  const main = boundsOf(englandRings.flat().map(project));
  const scale = MAIN_WIDTH / (main.maxX - main.minX);
  const toMain = ([x, y]: Position): Position => [
    (x - main.minX) * scale,
    (y - main.minY) * scale,
  ];
  const height = Math.ceil((main.maxY - main.minY) * scale);

  // Inset: London, enlarged, to the right of England and level with London
  const ldn = boundsOf(londonRings.flat().map(project).map(toMain));
  const insetScale = (MAIN_WIDTH * INSET_WIDTH) / (ldn.maxX - ldn.minX);
  const insetLeft = MAIN_WIDTH * (1 + INSET_GAP);
  const insetHeight = (ldn.maxY - ldn.minY) * insetScale;
  const ldnMidY = (ldn.minY + ldn.maxY) / 2;
  // Keep the inset within the canvas vertically
  const insetTop = Math.min(
    Math.max(ldnMidY - insetHeight / 2 - MAIN_WIDTH * INSET_RISE, 0),
    height - insetHeight,
  );
  const toInset = (p: Position): Position => {
    const [x, y] = toMain(p);
    return [
      insetLeft + (x - ldn.minX) * insetScale,
      insetTop + (y - ldn.minY) * insetScale,
    ];
  };
  const width = Math.ceil(insetLeft + MAIN_WIDTH * INSET_WIDTH);

  // Markers: one per team, at the mean of its areas' points
  const points = new Map(
    (lpaPoints as LpaPoint[]).map((p) => [p.reference, p]),
  );
  const unmapped: string[] = [];
  const placed: (Omit<MapMarker, "x" | "y"> & { x: number; y: number })[] = [];

  for (const lpa of lpas) {
    const references = TEAM_AREAS[lpa.slug];
    if (!references) {
      unmapped.push(lpa.slug);
      continue;
    }
    const areas = references
      .map((ref) => points.get(ref))
      .filter((p): p is LpaPoint => Boolean(p));
    if (!areas.length) continue;

    const transform = areas.every((a) => a.london) ? toInset : toMain;
    const positions = areas.map(({ point: [lon = 0, lat = 0] }) =>
      transform(project([lon, lat])),
    );

    placed.push({
      slug: lpa.slug,
      name: lpa.name.trim(),
      status: hasListedServices(lpa) ? "live" : "comingSoon",
      x: mean(positions.map(([x]) => x)),
      y: mean(positions.map(([, y]) => y)),
    });
  }

  spreadMarkers(placed);

  const markers: MapMarker[] = placed.map((marker) => ({
    ...marker,
    x: (marker.x / width) * 100,
    y: (marker.y / height) * 100,
  }));

  if (unmapped.length) {
    console.warn(
      `[lpa-map] No area defined for team(s): ${unmapped.join(", ")}. Add them to TEAM_AREAS.`,
    );
  }

  // Dashed connector from London's east edge to the inset's west edge
  const connector = {
    x1: ldn.maxX,
    y1: ldnMidY,
    x2: insetLeft,
    y2: insetTop + insetHeight / 2,
  };

  return {
    width,
    height,
    englandPath: toPath(englandRings, toMain),
    londonPath: toPath(londonRings, toMain),
    insetPath: toPath(londonRings, toInset),
    connector,
    markers: markers.sort((a, b) => a.name.localeCompare(b.name)),
    markerSize: (MARKER_SIZE / width) * 100,
  };
}
