import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  LuPlane as Plane,
  LuCompass as Compass,
  LuVolume2 as Volume2,
  LuVolumeX as VolumeX,
  LuCpu as Cpu,
  LuAward as Award,
  LuSend as Send,
  LuCopy as Copy,
  LuCheck as Check,
  LuExternalLink as ExternalLink,
  LuChevronUp as ChevronUp,
  LuChevronDown as ChevronDown,
  LuChevronLeft as ChevronLeft,
  LuChevronRight as ChevronRight,
  LuRadio as Radio,
  LuLayers as Layers,
  LuClock as Clock,
  LuMapPin as MapPin,
  LuBriefcase as Briefcase,
  LuGraduationCap as GraduationCap,
  LuX as X,
  LuActivity as Activity,
  LuArrowUpRight as ArrowUpRight,
  LuRadar as Radar,
  LuSun as Sun,
  LuMoon as Moon,
} from 'react-icons/lu';

// ============================================================================
// 1. OWNER CONFIGURATION CONSTANTS (EDIT YOUR PORTFOLIO DETAILS HERE)
// ============================================================================
import {
  PORTFOLIO_CONFIG, SERVICES_DATA, PROJECTS_DATA, SKILLS_MATRIX,
  EXPERIENCE_LOG, EDUCATION_DATA, AWARDS_DATA
} from './portfolio-data.js';

import { applyLanguage, LanguageContext, readLanguage, translator, useLanguage } from '../../context/LanguageContext';

import CockpitEntrance from './CockpitEntrance.jsx';

const DailyAssistant = React.lazy(() => import('../pages/DailyAssistant'));
const Articles = React.lazy(() => import('../pages/Articles'));

// ============================================================================
// 2. SPATIAL 2D AIRSPACE MAP DEFINITION (COL, ROW GRID)
// ============================================================================
// Layout:
//                   [ awards (0, -1) ]
// [ services (-1,0) ] [ home (0, 0) ] [ projects (1, 0) ]
//                 [ experience (0, 1) ]
//                  [ contact (0, 2) ]
const REGIONS = {
  home: {
    id: 'home',
    title: 'THE CAPITAL',
    subtitle: 'Command Hub',
    shortLabel: 'HOME',
    col: 0,
    row: 0,
    hash: '#/home',
    coords: "18°48'S 047°29'E",
    latDeg: -18.8,
    lonDeg: 47.48,
    icao: 'FMMI // ANTANANARIVO',
    flightLevel: 'HUB-787',
    mach: '0.85',
    heading: '000°',
    sectorCode: 'CTR-00'
  },
  awards: {
    id: 'awards',
    title: 'HONORS & COMMENDATIONS',
    subtitle: 'Verified Flight Credentials',
    shortLabel: 'AWARDS',
    col: 0,
    row: -1,
    hash: '#/awards',
    coords: "64°08'N 021°56'W",
    latDeg: 64.1,
    lonDeg: -4.5,
    icao: 'BIKF // LFPG',
    flightLevel: 'FL410',
    mach: '0.86',
    heading: '360°',
    sectorCode: 'NTH-01'
  },
  services: {
    id: 'services',
    title: 'FLIGHT PLAN',
    subtitle: 'End-to-End Consulting Capabilities',
    shortLabel: 'SERVICES',
    col: -1,
    row: 0,
    hash: '#/services',
    coords: "40°38'N 073°46'W",
    latDeg: 38.5,
    lonDeg: -74.0,
    icao: 'KJFK // KORD',
    flightLevel: 'FL380',
    mach: '0.84',
    heading: '270°',
    sectorCode: 'WST-02'
  },
  projects: {
    id: 'projects',
    title: 'HANGAR // FLIGHT LOGS',
    subtitle: 'Mission Case Studies',
    shortLabel: 'PROJECTS',
    col: 1,
    row: 0,
    hash: '#/projects',
    coords: "35°33'N 139°46'E",
    latDeg: 35.6,
    lonDeg: 139.7,
    icao: 'RJTT // VHHH',
    flightLevel: 'FL390',
    mach: '0.85',
    heading: '090°',
    sectorCode: 'EST-03'
  },
  experience: {
    id: 'experience',
    title: 'BLACK BOX // FLIGHT HOURS',
    subtitle: 'Skills, Experience & Credentials',
    shortLabel: 'EXPERIENCE',
    col: 0,
    row: 1,
    hash: '#/experience',
    coords: "18°52'S 047°31'E",
    latDeg: -18.9,
    lonDeg: 47.5,
    icao: 'FMMI // WSSS',
    flightLevel: 'FL360',
    mach: '0.83',
    heading: '180°',
    sectorCode: 'STH-04'
  },
  contact: {
    id: 'contact',
    title: 'ATC TOWER // OPEN CHANNEL',
    subtitle: 'Direct Consulting Uplink',
    shortLabel: 'CONTACT',
    col: 0,
    row: 2,
    hash: '#/contact',
    coords: "54°48'S 068°18'W",
    latDeg: -54.8,
    lonDeg: 25.3,
    icao: 'OMDB // NZCH',
    flightLevel: 'ATC-TWR',
    mach: '0.00',
    heading: '180°',
    sectorCode: 'TRM-05'
  }
};

const FLIGHT_DURATION_MS = 1350;
const COCKPIT_LAUNCH_MS = 900;
const COCKPIT_ENTERED_KEY = 'tiahm-cockpit-entered';

function showCockpitOnEntry() {
  if (resolveInitialRegion() !== 'home' && window.location.hash) return false;
  try {
    return window.sessionStorage.getItem(COCKPIT_ENTERED_KEY) !== 'true';
  } catch {
    return true;
  }
}
const SCROLL_SEQUENCE = ['home', 'services', 'projects', 'experience', 'awards', 'contact'];
const STORAGE_KEY = 'b787_portfolio_active_region';
const THEME_STORAGE_KEY = 'b787_portfolio_theme_mode';

// ============================================================================
// 2B. SPHERICAL / POLE-CONVERGENT CARTOGRAPHIC PROJECTION & WORLD LANDMASSES
// ============================================================================
// World SVG space: 3600 x 4600
// Sector centers in SVG coordinates:
//   Home (0,0)       -> (1800, 1950)  [Prime Meridian / Euro-Med & North Africa Hub]
//   Awards (0,-1)    -> (1800, 1050)  [High-North Polar / Nordic-Arctic Airspace]
//   Services (-1,0)  -> (900,  1950)  [North & Central America / Transatlantic West]
//   Projects (1,0)   -> (2700, 1950)  [East Asia / Indo-Pacific Rim]
//   Experience (0,1) -> (1800, 2850)  [Southern Africa, Madagascar & Indian Ocean]
//   Contact (0,2)    -> (1800, 3750)  [Southern Ocean / Sub-Antarctic Terminal]
const MAP_NORTH_POLE = { x: 1800, y: 170 };
const MAP_SOUTH_POLE = { x: 1800, y: 4430 };
const MAP_EQUATOR_Y = 2320;

function projectSphericalPoint(lonDeg, latDeg) {
  // Normalized latitude t in [-1 (90S), +1 (90N)]
  const clampedLat = Math.max(-86, Math.min(86, latDeg));
  const latRad = (clampedLat * Math.PI) / 180;
  // Pole-convergent Robinson/Winkel-inspired horizontal scale factor:
  // Meridians smoothly pinch toward North Pole (above Awards) and South Pole (below Contact)
  const convergence = Math.pow(Math.cos(latRad), 0.78) * 0.88 + 0.12;

  // Map latitude to Y between North Pole (170) and South Pole (4430)
  const normLat = clampedLat / 90; // -1..1
  const baseY = MAP_EQUATOR_Y - normLat * 1980;

  // Subtle spherical parallel sag/bow: outer longitudes curve toward the poles
  const lonNorm = lonDeg / 180; // -1..1
  const sphericalArcSag = -normLat * Math.pow(lonNorm, 2) * 165;

  const x = 1800 + lonNorm * 1460 * convergence;
  const y = baseY + sphericalArcSag;
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

function buildProjectedPolygon(coordsList) {
  if (!coordsList.length) return '';
  return (
    coordsList
      .map(([lon, lat], i) => {
        const pt = projectSphericalPoint(lon, lat);
        return `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`;
      })
      .join(' ') + ' Z'
  );
}

function buildMeridianPath(lonDeg) {
  const steps = [];
  for (let lat = -85; lat <= 85; lat += 5) {
    const pt = projectSphericalPoint(lonDeg, lat);
    steps.push(`${steps.length === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`);
  }
  return steps.join(' ');
}

function buildParallelPath(latDeg) {
  const steps = [];
  for (let lon = -175; lon <= 175; lon += 5) {
    const pt = projectSphericalPoint(lon, latDeg);
    steps.push(`${steps.length === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`);
  }
  return steps.join(' ');
}

function formatLiveLatLon(lat, lon) {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  const aLat = Math.abs(lat);
  const aLon = Math.abs(lon);
  const latD = Math.floor(aLat);
  const latM = Math.floor((aLat - latD) * 60);
  const lonD = Math.floor(aLon);
  const lonM = Math.floor((aLon - lonD) * 60);
  return `${String(latD).padStart(2, '0')}°${String(latM).padStart(2, '0')}'${ns} ${String(lonD).padStart(3, '0')}°${String(lonM).padStart(2, '0')}'${ew}`;
}

// Detailed stylized continental landmasses in (lon, lat) pairs projected onto our pole-convergent globe
const WORLD_CONTINENTS = [
  {
    id: 'north-america',
    name: 'NORTH AMERICA',
    coords: [
      [-166, 66], [-152, 71], [-132, 70], [-112, 73], [-92, 72], [-78, 68],
      [-64, 62], [-54, 51], [-62, 45], [-70, 42], [-75, 36], [-81, 26],
      [-88, 29], [-96, 26], [-98, 19], [-88, 15], [-82, 9], [-86, 12],
      [-104, 19], [-114, 29], [-122, 37], [-125, 48], [-136, 58], [-150, 61], [-164, 61]
    ],
    elevation: [
      [-124, 56], [-114, 54], [-106, 44], [-108, 33], [-118, 36], [-123, 47]
    ]
  },
  {
    id: 'south-america',
    name: 'SOUTH AMERICA',
    coords: [
      [-78, 10], [-68, 11], [-58, 7], [-48, -1], [-35, -6], [-38, -15],
      [-42, -23], [-52, -33], [-62, -41], [-67, -51], [-71, -55], [-75, -49],
      [-73, -37], [-71, -22], [-78, -10], [-81, -3], [-79, 5]
    ],
    elevation: [
      [-76, 3], [-72, -10], [-68, -24], [-70, -40], [-73, -30], [-77, -12]
    ]
  },
  {
    id: 'greenland',
    name: 'GREENLAND // ARCTIC',
    coords: [
      [-56, 78], [-34, 83], [-16, 80], [-20, 71], [-36, 65], [-45, 60], [-53, 66], [-58, 73]
    ],
    elevation: [
      [-46, 76], [-30, 78], [-28, 71], [-43, 67]
    ]
  },
  {
    id: 'iceland-uk',
    name: 'NORTH ATLANTIC ARCHIPELAGO',
    coords: [
      [-24, 65], [-14, 66], [-15, 63], [-23, 63]
    ]
  },
  {
    id: 'british-isles',
    name: 'UK & IRELAND',
    coords: [
      [-9, 58], [-1, 59], [2, 52], [-5, 50], [-10, 53]
    ]
  },
  {
    id: 'eurasia',
    name: 'EURASIA',
    coords: [
      [-9, 37], [-9, 43], [-2, 44], [-4, 48], [4, 52], [10, 57], [6, 62],
      [16, 69], [28, 71], [46, 69], [68, 73], [96, 76], [128, 73], [156, 70],
      [174, 66], [162, 58], [142, 53], [136, 44], [129, 36], [122, 31],
      [116, 23], [108, 17], [103, 2], [98, 9], [91, 22], [84, 17], [78, 8],
      [72, 20], [64, 25], [56, 26], [50, 30], [58, 22], [54, 15], [44, 12],
      [39, 22], [35, 31], [27, 37], [22, 39], [15, 40], [11, 44], [5, 43], [-2, 37]
    ],
    elevation: [
      [72, 36], [86, 38], [101, 35], [98, 28], [82, 28], [70, 31]
    ]
  },
  {
    id: 'scandinavia-svalbard',
    name: 'SVALBARD POLAR',
    coords: [
      [12, 77], [26, 80], [28, 77], [15, 76]
    ]
  },
  {
    id: 'africa',
    name: 'AFRICA',
    coords: [
      [-17, 15], [-13, 26], [-6, 35], [10, 37], [22, 33], [32, 31], [39, 21],
      [43, 12], [51, 12], [48, 3], [41, -4], [40, -14], [35, -24], [28, -33],
      [18, -35], [14, -23], [12, -12], [9, -2], [8, 5], [1, 6], [-8, 5], [-16, 11]
    ],
    elevation: [
      [28, 8], [37, 6], [36, -12], [26, -18], [24, -4]
    ]
  },
  {
    id: 'madagascar',
    name: 'MADAGASCAR',
    coords: [
      [49, -12], [51, -16], [48, -25], [44, -25], [44, -17], [47, -13]
    ]
  },
  {
    id: 'japan',
    name: 'JAPAN ARCHIPELAGO',
    coords: [
      [141, 45], [145, 43], [141, 36], [134, 33], [130, 31], [132, 35], [138, 40]
    ]
  },
  {
    id: 'maritime-sea',
    name: 'INDONESIA & MARITIME SE ASIA',
    coords: [
      [96, 5], [105, -2], [115, -6], [124, -8], [120, -3], [108, 2], [101, 6]
    ]
  },
  {
    id: 'borneo-philippines',
    name: 'BORNEO & PHILIPPINES',
    coords: [
      [110, 2], [118, 6], [124, 12], [126, 7], [118, -3], [111, -3]
    ]
  },
  {
    id: 'australia',
    name: 'AUSTRALIA',
    coords: [
      [114, -22], [123, -16], [132, -12], [142, -11], [148, -19], [153, -27],
      [150, -37], [141, -38], [131, -32], [122, -34], [115, -34], [113, -27]
    ],
    elevation: [
      [126, -22], [138, -21], [144, -29], [132, -29]
    ]
  },
  {
    id: 'new-zealand',
    name: 'NEW ZEALAND',
    coords: [
      [173, -35], [178, -38], [172, -44], [167, -46], [170, -40]
    ]
  },
  {
    id: 'antarctica',
    name: 'ANTARCTIC SHELF',
    coords: [
      [-172, -74], [-130, -73], [-85, -71], [-60, -64], [-42, -72], [-10, -70],
      [25, -69], [65, -68], [105, -67], [145, -68], [172, -72], [172, -83],
      [90, -84], [0, -84], [-90, -84], [-172, -83]
    ]
  }
];

// Major ICAO Aviation Waypoint Beacons plotted onto the spherical map
const COCKPIT_MAP = {
  continents: WORLD_CONTINENTS.slice(0, 10).map(({ id, coords }) => ({ id, path: buildProjectedPolygon(coords) })),
  meridians: [-120, -60, 0, 60, 120].map(buildMeridianPath),
  parallels: [-30, 0, 30, 60].map(buildParallelPath),
};

const AVIATION_WAYPOINTS = [
  { icao: 'KJFK', city: 'NEW YORK', lon: -73.8, lat: 40.6, major: true },
  { icao: 'KSFO', city: 'SAN FRANCISCO', lon: -122.4, lat: 37.6, major: false },
  { icao: 'SBGR', city: 'SAO PAULO', lon: -46.5, lat: -23.4, major: false },
  { icao: 'BIKF', city: 'REYKJAVIK', lon: -22.6, lat: 63.9, major: true },
  { icao: 'EGLL', city: 'LONDON', lon: -0.45, lat: 51.5, major: true },
  { icao: 'LFPG', city: 'PARIS', lon: 2.55, lat: 49.0, major: false },
  { icao: 'LSZH', city: 'ZURICH', lon: 8.55, lat: 47.45, major: true },
  { icao: 'OMDB', city: 'DUBAI', lon: 55.36, lat: 25.25, major: true },
  { icao: 'FMMI', city: 'ANTANANARIVO', lon: 47.48, lat: -18.8, major: true },
  { icao: 'FACT', city: 'CAPE TOWN', lon: 18.6, lat: -33.9, major: false },
  { icao: 'WSSS', city: 'SINGAPORE', lon: 103.99, lat: 1.36, major: true },
  { icao: 'VHHH', city: 'HONG KONG', lon: 113.9, lat: 22.3, major: false },
  { icao: 'RJTT', city: 'TOKYO HANEDA', lon: 139.78, lat: 35.55, major: true },
  { icao: 'YSSY', city: 'SYDNEY', lon: 151.18, lat: -33.95, major: false },
  { icao: 'NZCH', city: 'CHRISTCHURCH', lon: 172.53, lat: -43.49, major: true }
];

// ============================================================================
// 2C. EXPANSIVE SPHERICAL WORLD-MAP & CONVERGENT GRATICULE LAYER
// ============================================================================
const WorldMapBackground = React.memo(function WorldMapBackground({
  cameraCol,
  cameraRow,
  activeRegion,
  previousRegion,
  flightProgress,
  isLight
}) {
  const { t } = useLanguage();
  // Precompute projected continent paths, coastal bathymetry halos, graticule lines, and ICAO beacons
  const mapGeometry = useMemo(() => {
    const continents = WORLD_CONTINENTS.map((c) => ({
      ...c,
      d: buildProjectedPolygon(c.coords),
      elevD: c.elevation ? buildProjectedPolygon(c.elevation) : null
    }));

    const meridians = [];
    for (let lon = -165; lon <= 165; lon += 15) {
      meridians.push({
        lon,
        isPrime: lon === 0,
        isMajor: lon % 30 === 0,
        d: buildMeridianPath(lon),
        labelPt: projectSphericalPoint(lon, 8)
      });
    }

    const parallels = [];
    for (let lat = -75; lat <= 75; lat += 15) {
      parallels.push({
        lat,
        isEquator: lat === 0,
        isPolarCircle: Math.abs(lat) === 60 || Math.abs(lat) === 75,
        d: buildParallelPath(lat),
        labelLeft: projectSphericalPoint(-120, lat),
        labelCenter: projectSphericalPoint(14, lat)
      });
    }

    const beacons = AVIATION_WAYPOINTS.map((wp) => ({
      ...wp,
      pt: projectSphericalPoint(wp.lon, wp.lat)
    }));

    // Sector positions in 3600 x 4600 SVG space
    const sectorCenters = {
      home: { x: 1800, y: 1950 },
      awards: { x: 1800, y: 1050 },
      services: { x: 900, y: 1950 },
      projects: { x: 2700, y: 1950 },
      experience: { x: 1800, y: 2850 },
      contact: { x: 1800, y: 3750 }
    };

    return { continents, meridians, parallels, beacons, sectorCenters };
  }, []);

  // Compute curved Great-Circle quadratic Bezier flight arc between previousRegion and activeRegion
  const activeFlightArc = useMemo(() => {
    const fromId = previousRegion || 'home';
    const toId = activeRegion;
    if (fromId === toId) return null;

    const p0 = mapGeometry.sectorCenters[fromId];
    const p2 = mapGeometry.sectorCenters[toId];
    if (!p0 || !p2) return null;

    // Great-circle poleward curvature bulge: East-West flights arch poleward!
    const midX = (p0.x + p2.x) / 2;
    const midY = (p0.y + p2.y) / 2;
    const dx = p2.x - p0.x;
    const dy = p2.y - p0.y;
    const isNorthernHemisphere = midY <= MAP_EQUATOR_Y;
    // Curve toward nearer pole on lateral transitions, or gently curve eastward/westward on vertical legs
    const ctrlX = Math.abs(dx) > 100 ? midX : midX + (dy > 0 ? 190 : -190);
    const ctrlY =
      Math.abs(dx) > 100
        ? midY + (isNorthernHemisphere ? -240 : 240)
        : midY;

    // Point along quadratic Bezier at t = flightProgress
    const t = Math.max(0, Math.min(1, flightProgress));
    const oneMinusT = 1 - t;
    const planeX =
      oneMinusT * oneMinusT * p0.x +
      2 * oneMinusT * t * ctrlX +
      t * t * p2.x;
    const planeY =
      oneMinusT * oneMinusT * p0.y +
      2 * oneMinusT * t * ctrlY +
      t * t * p2.y;

    // Tangent vector for realistic aircraft nose heading along curved great-circle arc
    const tanX = 2 * oneMinusT * (ctrlX - p0.x) + 2 * t * (p2.x - ctrlX);
    const tanY = 2 * oneMinusT * (ctrlY - p0.y) + 2 * t * (p2.y - ctrlY);
    const tangentDeg = (Math.atan2(tanX, -tanY) * 180) / Math.PI;

    return {
      d: `M ${p0.x} ${p0.y} Q ${ctrlX} ${ctrlY} ${p2.x} ${p2.y}`,
      p0,
      p2,
      planeX,
      planeY,
      tangentDeg
    };
  }, [activeRegion, previousRegion, flightProgress, mapGeometry.sectorCenters]);

  // Subtle dynamic planetary perspective shift based on camera latitude/longitude
  const perspectiveShiftX = -cameraCol * 28;
  const perspectiveShiftY = -cameraRow * 22;

  const cyanAccent = isLight ? '#0284C7' : '#38BDF8';
  const indigoAccent = isLight ? '#4F46E5' : '#6366F1';

  return (
    <div
      className="pointer-events-none absolute select-none transition-colors duration-500"
      style={{
        left: '-130vw',
        top: '-155dvh',
        width: '360vw',
        height: '460dvh',
        transform: `translate3d(${perspectiveShiftX}px, ${perspectiveShiftY}px, 0)`
      }}
    >
      <svg
        viewBox="0 0 3600 4600"
        preserveAspectRatio="none"
        className="w-full h-full"
      >
        <defs>
          <radialGradient id="planetLimbGlow" cx="50%" cy="46%" r="52%">
            <stop offset="0%" stopColor={isLight ? 'rgba(186, 230, 253, 0.45)' : 'rgba(14, 34, 68, 0.36)'} />
            <stop offset="65%" stopColor={isLight ? 'rgba(224, 242, 254, 0.24)' : 'rgba(8, 19, 40, 0.18)'} />
            <stop offset="100%" stopColor={isLight ? 'rgba(240, 246, 252, 0)' : 'rgba(5, 10, 20, 0)'} />
          </radialGradient>

          <radialGradient id="polarAuroraNorth" cx="50%" cy="8%" r="28%">
            <stop offset="0%" stopColor={isLight ? 'rgba(2, 132, 199, 0.14)' : 'rgba(56, 189, 248, 0.18)'} />
            <stop offset="55%" stopColor={isLight ? 'rgba(79, 70, 229, 0.06)' : 'rgba(99, 102, 241, 0.08)'} />
            <stop offset="100%" stopColor={isLight ? 'rgba(240, 246, 252, 0)' : 'rgba(5, 10, 20, 0)'} />
          </radialGradient>

          <radialGradient id="polarAuroraSouth" cx="50%" cy="92%" r="28%">
            <stop offset="0%" stopColor={isLight ? 'rgba(79, 70, 229, 0.12)' : 'rgba(99, 102, 241, 0.16)'} />
            <stop offset="60%" stopColor={isLight ? 'rgba(2, 132, 199, 0.05)' : 'rgba(56, 189, 248, 0.06)'} />
            <stop offset="100%" stopColor={isLight ? 'rgba(240, 246, 252, 0)' : 'rgba(5, 10, 20, 0)'} />
          </radialGradient>

          <linearGradient id="landmassFillGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isLight ? 'rgba(201, 221, 242, 0.88)' : 'rgba(18, 37, 68, 0.68)'} />
            <stop offset="50%" stopColor={isLight ? 'rgba(190, 213, 237, 0.84)' : 'rgba(14, 29, 55, 0.62)'} />
            <stop offset="100%" stopColor={isLight ? 'rgba(179, 205, 232, 0.90)' : 'rgba(11, 23, 46, 0.72)'} />
          </linearGradient>

          <pattern id="landTacticalDots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle
              cx="4"
              cy="4"
              r="0.95"
              fill={isLight ? 'rgba(2, 132, 199, 0.24)' : 'rgba(56, 189, 248, 0.16)'}
            />
          </pattern>
        </defs>

        {/* Planetary Atmospheric Limb & Polar Convergence Glows */}
        <ellipse cx="1800" cy="2300" rx="1640" ry="2140" fill="url(#planetLimbGlow)" />
        <ellipse cx="1800" cy="450" rx="1150" ry="480" fill="url(#polarAuroraNorth)" />
        <ellipse cx="1800" cy="4180" rx="1150" ry="480" fill="url(#polarAuroraSouth)" />

        {/* ================================================================ */}
        {/* 1. CONTINENTAL BATHYMETRY SHELF & TACTICAL WORLD LANDMASSES       */}
        {/* ================================================================ */}
        <g>
          {mapGeometry.continents.map((cont) => (
            <g key={cont.id}>
              {/* Outer Shallow Coastal Bathymetry Shelf Contour */}
              <path
                d={cont.d}
                fill="none"
                stroke={isLight ? 'rgba(2, 132, 199, 0.10)' : 'rgba(56, 189, 248, 0.08)'}
                strokeWidth="16"
                strokeLinejoin="round"
              />
              <path
                d={cont.d}
                fill="none"
                stroke={isLight ? 'rgba(2, 132, 199, 0.18)' : 'rgba(56, 189, 248, 0.13)'}
                strokeWidth="6"
                strokeLinejoin="round"
              />

              {/* Continental Landmass Fill */}
              <path
                d={cont.d}
                fill="url(#landmassFillGrad)"
                stroke={isLight ? 'rgba(2, 132, 199, 0.52)' : 'rgba(56, 189, 248, 0.34)'}
                strokeWidth="1.7"
                strokeLinejoin="round"
              />

              {/* Subtle Avionics Tactical Dot Matrix Inside Continents */}
              <path d={cont.d} fill="url(#landTacticalDots)" />

              {/* Inner Topographic Elevation Contour Ring */}
              {cont.elevD && (
                <path
                  d={cont.elevD}
                  fill={isLight ? 'rgba(255, 255, 255, 0.28)' : 'rgba(56, 189, 248, 0.04)'}
                  stroke={isLight ? 'rgba(79, 70, 229, 0.34)' : 'rgba(99, 102, 241, 0.24)'}
                  strokeWidth="1.1"
                  strokeDasharray="5 4"
                  strokeLinejoin="round"
                />
              )}
            </g>
          ))}
        </g>

        {/* ================================================================ */}
        {/* 2. POLE-CONVERGENT SPHERICAL LONGITUDE & LATITUDE GRATICULE       */}
        {/* ================================================================ */}
        <g>
          {/* Polar Convergence Vortex Rings (North Pole above Awards, South Pole below Contact) */}
          {[70, 145, 240].map((r) => (
            <g key={`pole-rings-${r}`}>
              <ellipse
                cx={MAP_NORTH_POLE.x}
                cy={MAP_NORTH_POLE.y + 75}
                rx={r * 1.65}
                ry={r * 0.58}
                fill="none"
                stroke={isLight ? 'rgba(2, 132, 199, 0.26)' : 'rgba(56, 189, 248, 0.18)'}
                strokeWidth="1"
                strokeDasharray="4 5"
              />
              <ellipse
                cx={MAP_SOUTH_POLE.x}
                cy={MAP_SOUTH_POLE.y - 75}
                rx={r * 1.65}
                ry={r * 0.58}
                fill="none"
                stroke={isLight ? 'rgba(79, 70, 229, 0.24)' : 'rgba(99, 102, 241, 0.18)'}
                strokeWidth="1"
                strokeDasharray="4 5"
              />
            </g>
          ))}

          {/* Converging Longitude Meridians */}
          {mapGeometry.meridians.map((m) => (
            <g key={`meridian-${m.lon}`}>
              <path
                d={m.d}
                fill="none"
                stroke={
                  m.isPrime
                    ? isLight
                      ? 'rgba(2, 132, 199, 0.42)'
                      : 'rgba(56, 189, 248, 0.32)'
                    : m.isMajor
                    ? isLight
                      ? 'rgba(2, 132, 199, 0.22)'
                      : 'rgba(56, 189, 248, 0.15)'
                    : isLight
                    ? 'rgba(2, 132, 199, 0.11)'
                    : 'rgba(56, 189, 248, 0.075)'
                }
                strokeWidth={m.isPrime ? '1.6' : m.isMajor ? '1.1' : '0.8'}
                strokeDasharray={m.isPrime ? '8 4' : m.isMajor ? 'none' : '3 6'}
              />
              {m.isMajor && (
                <text
                  x={m.labelPt.x + 6}
                  y={MAP_EQUATOR_Y - 10}
                  fill={isLight ? 'rgba(3, 105, 161, 0.65)' : 'rgba(56, 189, 248, 0.42)'}
                  fontSize="12"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {m.lon === 0
                    ? '000° UTC PRIME'
                    : `${String(Math.abs(m.lon)).padStart(3, '0')}°${m.lon > 0 ? 'E' : 'W'}`}
                </text>
              )}
            </g>
          ))}

          {/* Curved Spherical Latitude Parallels */}
          {mapGeometry.parallels.map((p) => (
            <g key={`parallel-${p.lat}`}>
              <path
                d={p.d}
                fill="none"
                stroke={
                  p.isEquator
                    ? isLight
                      ? 'rgba(5, 150, 105, 0.42)'
                      : 'rgba(16, 185, 129, 0.30)'
                    : p.isPolarCircle
                    ? isLight
                      ? 'rgba(79, 70, 229, 0.28)'
                      : 'rgba(99, 102, 241, 0.22)'
                    : isLight
                    ? 'rgba(2, 132, 199, 0.18)'
                    : 'rgba(56, 189, 248, 0.12)'
                }
                strokeWidth={p.isEquator ? '1.7' : '1'}
                strokeDasharray={p.isEquator ? '10 5' : p.isPolarCircle ? '5 5' : 'none'}
              />
              <text
                x={p.labelCenter.x + 12}
                y={p.labelCenter.y - 7}
                fill={
                  p.isEquator
                    ? isLight
                      ? 'rgba(5, 150, 105, 0.78)'
                      : 'rgba(16, 185, 129, 0.55)'
                    : isLight
                    ? 'rgba(71, 85, 105, 0.65)'
                    : 'rgba(148, 163, 184, 0.42)'
                }
                fontSize="12"
                fontFamily="JetBrains Mono, monospace"
              >
                {p.lat === 0
                  ? 'EQUATOR 00°00′'
                  : `${String(Math.abs(p.lat)).padStart(2, '0')}°${p.lat > 0 ? 'N' : 'S'}`}
              </text>
            </g>
          ))}

          {/* North & South Geographic Pole Apex Beacons */}
          <g transform={`translate(${MAP_NORTH_POLE.x}, ${MAP_NORTH_POLE.y + 75})`}>
            <circle
              r="7"
              fill={isLight ? 'rgba(2,132,199,0.22)' : 'rgba(56,189,248,0.25)'}
              stroke={cyanAccent}
              strokeWidth="1.5"
            />
            <text
              y="-14"
              textAnchor="middle"
              fill={cyanAccent}
              fontSize="13"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="2"
            >
              {t("▲ GEOGRAPHIC NORTH POLE // 90°00′N")}
            </text>
          </g>
          <g transform={`translate(${MAP_SOUTH_POLE.x}, ${MAP_SOUTH_POLE.y - 75})`}>
            <circle
              r="7"
              fill={isLight ? 'rgba(79,70,229,0.22)' : 'rgba(99,102,241,0.25)'}
              stroke={indigoAccent}
              strokeWidth="1.5"
            />
            <text
              y="24"
              textAnchor="middle"
              fill={isLight ? '#4F46E5' : '#818CF8'}
              fontSize="13"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="2"
            >
              {t("▼ GEOGRAPHIC SOUTH POLE // 90°00′S")}
            </text>
          </g>
        </g>

        {/* ================================================================ */}
        {/* 3. GREAT-CIRCLE AIRWAY NETWORK & ICAO AIRPORT WAYPOINT BEACONS    */}
        {/* ================================================================ */}
        <g>
          {/* Curved Great-Circle Airways Connecting All 6 Portfolio Regions */}
          <path
            d="M 900 1950 Q 1350 1690 1800 1950 Q 2250 1690 2700 1950"
            fill="none"
            stroke={isLight ? 'rgba(2, 132, 199, 0.45)' : 'rgba(56, 189, 248, 0.34)'}
            strokeWidth="2.2"
            strokeDasharray="10 10"
            style={{ animation: 'flightDash 3.2s linear infinite' }}
          />
          <path
            d="M 1800 1050 Q 1840 1500 1800 1950 Q 1760 2400 1800 2850 Q 1840 3300 1800 3750"
            fill="none"
            stroke={isLight ? 'rgba(2, 132, 199, 0.42)' : 'rgba(56, 189, 248, 0.32)'}
            strokeWidth="2.2"
            strokeDasharray="10 10"
            style={{ animation: 'flightDash 3.2s linear infinite' }}
          />
          <path
            d="M 900 1950 Q 1180 1250 1800 1050 Q 2420 1250 2700 1950"
            fill="none"
            stroke={isLight ? 'rgba(79, 70, 229, 0.34)' : 'rgba(99, 102, 241, 0.28)'}
            strokeWidth="1.8"
            strokeDasharray="7 11"
          />
          <path
            d="M 900 1950 Q 1240 2560 1800 2850 Q 2360 2560 2700 1950"
            fill="none"
            stroke={isLight ? 'rgba(79, 70, 229, 0.32)' : 'rgba(99, 102, 241, 0.26)'}
            strokeWidth="1.8"
            strokeDasharray="7 11"
          />
          <path
            d="M 900 1950 Q 1150 3200 1800 3750 Q 2450 3200 2700 1950"
            fill="none"
            stroke={isLight ? 'rgba(2, 132, 199, 0.24)' : 'rgba(56, 189, 248, 0.16)'}
            strokeWidth="1.4"
            strokeDasharray="5 12"
          />

          {/* Live Highlighted Active Great-Circle Flight Vector Arc */}
          {activeFlightArc && (
            <g>
              <path
                d={activeFlightArc.d}
                fill="none"
                stroke={isLight ? 'rgba(2, 132, 199, 0.24)' : 'rgba(56, 189, 248, 0.22)'}
                strokeWidth="9"
                strokeLinecap="round"
              />
              <path
                d={activeFlightArc.d}
                fill="none"
                stroke={cyanAccent}
                strokeWidth="2.8"
                strokeDasharray="12 6"
                style={{ animation: 'flightDash 1.4s linear infinite' }}
              />
              {/* Animated Boeing 787 Silhouette Travelling Along Great-Circle Arc */}
              {flightProgress > 0.01 && flightProgress < 0.99 && (
                <g
                  transform={`translate(${activeFlightArc.planeX}, ${activeFlightArc.planeY}) rotate(${activeFlightArc.tangentDeg})`}
                >
                  <circle
                    r="22"
                    fill={isLight ? 'rgba(2, 132, 199, 0.18)' : 'rgba(56, 189, 248, 0.16)'}
                    stroke={cyanAccent}
                    strokeWidth="1"
                  />
                  <path
                    d="M 0 -14 L 3.5 -3 L 15 4 L 15 7 L 3.5 3.5 L 2.5 11 L 7 14.5 L 7 16.5 L 0 14.5 L -7 16.5 L -7 14.5 L -2.5 11 L -3.5 3.5 L -15 7 L -15 4 L -3.5 -3 Z"
                    fill={cyanAccent}
                  />
                </g>
              )}
            </g>
          )}

          {/* ICAO Aviation Hub Beacons */}
          {mapGeometry.beacons.map((wp) => (
            <g key={wp.icao} transform={`translate(${wp.pt.x}, ${wp.pt.y})`}>
              {wp.major && (
                <circle
                  r="12"
                  fill="none"
                  stroke={isLight ? 'rgba(2, 132, 199, 0.55)' : 'rgba(56, 189, 248, 0.35)'}
                  strokeWidth="1"
                >
                  <animate attributeName="r" values="4;15" dur="3.2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.75;0" dur="3.2s" repeatCount="indefinite" />
                </circle>
              )}
              <polygon
                points="0,-4.5 4.5,0 0,4.5 -4.5,0"
                fill={wp.major ? cyanAccent : indigoAccent}
              />
              <text
                x="8"
                y="-2"
                fill={
                  wp.major
                    ? isLight
                      ? 'rgba(15, 23, 42, 0.88)'
                      : 'rgba(224, 242, 254, 0.78)'
                    : isLight
                    ? 'rgba(51, 65, 85, 0.72)'
                    : 'rgba(148, 163, 184, 0.58)'
                }
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="600"
              >
                {wp.icao}
              </text>
              <text
                x="8"
                y="9"
                fill={isLight ? 'rgba(71, 85, 105, 0.68)' : 'rgba(148, 163, 184, 0.45)'}
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {wp.city}
              </text>
            </g>
          ))}

          {/* 6 Regional Tactical Radar Rings Anchored Under Each Viewport */}
          {Object.entries(mapGeometry.sectorCenters).map(([id, pt]) => {
            const isCurrent = id === activeRegion;
            return (
              <g key={`sector-ring-${id}`} transform={`translate(${pt.x}, ${pt.y})`}>
                <circle
                  r="230"
                  fill="none"
                  stroke={
                    isCurrent
                      ? isLight
                        ? 'rgba(2, 132, 199, 0.36)'
                        : 'rgba(56, 189, 248, 0.24)'
                      : isLight
                      ? 'rgba(2, 132, 199, 0.16)'
                      : 'rgba(56, 189, 248, 0.09)'
                  }
                  strokeWidth="1.2"
                  strokeDasharray="6 8"
                />
                <circle
                  r="110"
                  fill="none"
                  stroke={
                    isCurrent
                      ? isLight
                        ? 'rgba(5, 150, 105, 0.32)'
                        : 'rgba(16, 185, 129, 0.22)'
                      : isLight
                      ? 'rgba(79, 70, 229, 0.14)'
                      : 'rgba(99, 102, 241, 0.08)'
                  }
                  strokeWidth="1"
                />
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
});

// ============================================================================
// 3. PORTFOLIO CONTENT DATA
// ============================================================================
// ============================================================================
function useSoundFX() {
  const [soundEnabled, setSoundEnabled] = useState(false);
  const audioCtxRef = useRef(null);
  const stopFlightRef = useRef(null);

  useEffect(() => () => stopFlightRef.current?.(), []);

  const ensureContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (!next) stopFlightRef.current?.();
      if (next) {
        const ctx = ensureContext();
        if (ctx) {
          // Soft activation chime
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, now);
          osc.frequency.exponentialRampToValueAtTime(1318.5, now + 0.12);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.exponentialRampToValueAtTime(0.045, now + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.19);
        }
      }
      return next;
    });
  }, [ensureContext]);

  const playHover = useCallback(() => {
    if (!soundEnabled) return;
    const ctx = ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1850, now);
      osc.frequency.exponentialRampToValueAtTime(1400, now + 0.018);
      gain.gain.setValueAtTime(0.02, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.022);
    } catch {}
  }, [soundEnabled, ensureContext]);

  const playFlight = useCallback(() => {
    if (!soundEnabled) return;
    const ctx = ensureContext();
    if (!ctx) return;
    try {
      stopFlightRef.current?.();
      const now = ctx.currentTime;
      const end = now + FLIGHT_DURATION_MS / 1000;
      const output = ctx.createGain();
      output.connect(ctx.destination);

      const notes = [392, 523.25].map((frequency, index) => {
        const start = now + index * 0.18;
        const tone = ctx.createOscillator();
        const envelope = ctx.createGain();
        tone.type = 'sine';
        tone.frequency.value = frequency;
        envelope.gain.setValueAtTime(0.0001, start);
        envelope.gain.exponentialRampToValueAtTime(index === 0 ? 0.032 : 0.023, start + 0.12);
        envelope.gain.exponentialRampToValueAtTime(0.0001, end - 0.04);
        tone.connect(envelope).connect(output);
        tone.start(start);
        tone.stop(end);
        return tone;
      });

      const stop = () => {
        const time = ctx.currentTime;
        output.gain.setTargetAtTime(0, time, 0.008);
        for (const tone of notes) tone.stop(Math.min(time + 0.04, end));
        stopFlightRef.current = null;
      };

      notes[1].onended = () => {
        output.disconnect();
        if (stopFlightRef.current === stop) stopFlightRef.current = null;
      };
      stopFlightRef.current = stop;
    } catch {}
  }, [soundEnabled, ensureContext]);

  const playRadarPing = useCallback(() => {
    if (!soundEnabled) return;
    const ctx = ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1046.5, now);
      osc.frequency.setValueAtTime(1318.5, now + 0.06);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.27);
    } catch {}
  }, [soundEnabled, ensureContext]);

  const playConfirm = useCallback(() => {
    if (!soundEnabled) return;
    const ctx = ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [1046.5, 1567.98].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const start = now + idx * 0.09;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.045, start);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.24);
      });
    } catch {}
  }, [soundEnabled, ensureContext]);

  // Crisp B787 electrochromic cabin window dimmer switch click
  const playThemeSwitch = useCallback(
    (nextIsLight) => {
      if (!soundEnabled) return;
      const ctx = ensureContext();
      if (!ctx) return;
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const f1 = nextIsLight ? 740 : 1108.73;
        const f2 = nextIsLight ? 1174.66 : 659.25;
        osc.frequency.setValueAtTime(f1, now);
        osc.frequency.exponentialRampToValueAtTime(f2, now + 0.085);
        gain.gain.setValueAtTime(0.038, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.12);
      } catch {}
    },
    [soundEnabled, ensureContext]
  );

  return {
    soundEnabled,
    getAudioContext: ensureContext,
    toggleSound,
    playHover,
    playFlight,
    playRadarPing,
    playConfirm,
    playThemeSwitch
  };
}

// ============================================================================
// 5. HELPER UTILITIES FOR ROUTING, THEME & GRID NEIGHBORS
// ============================================================================
function resolveInitialTheme() {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {}
  return 'dark';
}

function resolveInitialRegion() {
  if (typeof window === 'undefined') return 'home';
  const rawHash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (rawHash && REGIONS[rawHash]) {
    return rawHash;
  }
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && REGIONS[saved]) {
      return saved;
    }
  } catch {}
  return 'home';
}

function getRegionAtGrid(col, row) {
  return Object.values(REGIONS).find((r) => r.col === col && r.row === row) || null;
}

function getNearestRegion(floatCol, floatRow) {
  let best = REGIONS.home;
  let bestDist = Infinity;
  Object.values(REGIONS).forEach((r) => {
    const dist = Math.hypot(r.col - floatCol, r.row - floatRow);
    if (dist < bestDist) {
      bestDist = dist;
      best = r;
    }
  });
  return best.id;
}

// ============================================================================
// 6. BOEING 787 HUD PANEL WRAPPER WITH AVIONICS CORNER BRACKETS
// ============================================================================
const ThemeContext = React.createContext('dark');

function CockpitPanel({ children, className = '', onClick, onMouseEnter, glow = false, ...rest }) {
  const Tag = onClick ? 'button' : 'div';
  const theme = React.useContext(ThemeContext);
  const isLight = theme === 'light';

  return (
    <Tag
      type={onClick ? "button" : undefined}
      {...rest}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      className={`relative text-left rounded-xl backdrop-blur-md transition-all duration-300 ${
        isLight
          ? glow
            ? 'border border-sky-600/45 shadow-[0_10px_32px_rgba(2,132,199,0.16)]'
            : 'border border-sky-600/25 shadow-[0_8px_24px_rgba(15,23,42,0.06)] hover:border-sky-600/50'
          : glow
          ? 'border border-sky-400/50 shadow-[0_0_28px_rgba(56,189,248,0.16)]'
          : 'border border-sky-400/20 hover:border-sky-400/45'
      } ${className}`}
      style={{
        backgroundColor: isLight ? 'rgba(255, 255, 255, 0.80)' : 'rgba(14, 24, 44, 0.74)'
      }}
    >
      {/* Avionics HUD Corner Brackets */}
      <span
        className={`pointer-events-none absolute top-0 left-0 h-2.5 w-2.5 border-t-2 border-l-2 rounded-tl-sm ${
          isLight ? 'border-sky-600/65' : 'border-sky-400/60'
        }`}
      />
      <span
        className={`pointer-events-none absolute top-0 right-0 h-2.5 w-2.5 border-t-2 border-r-2 rounded-tr-sm ${
          isLight ? 'border-sky-600/65' : 'border-sky-400/60'
        }`}
      />
      <span
        className={`pointer-events-none absolute bottom-0 left-0 h-2.5 w-2.5 border-b-2 border-l-2 rounded-bl-sm ${
          isLight ? 'border-sky-600/65' : 'border-sky-400/60'
        }`}
      />
      <span
        className={`pointer-events-none absolute bottom-0 right-0 h-2.5 w-2.5 border-b-2 border-r-2 rounded-br-sm ${
          isLight ? 'border-sky-600/65' : 'border-sky-400/60'
        }`}
      />
      {children}
    </Tag>
  );
}

// ============================================================================
// 7. TOP-RIGHT BOEING 787 NAVIGATION DISPLAY (RADAR MINI-MAP)
// ============================================================================
function RadarMiniMap({ activeRegion, previousRegion, headingDeg, flightProgress, onNavigate, soundFX, isLight }) {
  const { t } = useLanguage();
  const [radarOpen, setRadarOpen] = useState(true);

  // Map coordinates inside 210x210 SVG radar display
  const nodeCoords = {
    awards: { x: 105, y: 30, label: 'AWARDS', code: 'N' },
    services: { x: 34, y: 88, label: 'SERVICES', code: 'W' },
    home: { x: 105, y: 88, label: 'HOME', code: 'HUB' },
    projects: { x: 176, y: 88, label: 'PROJECTS', code: 'E' },
    experience: { x: 105, y: 142, label: 'EXP', code: 'S1' },
    contact: { x: 105, y: 188, label: 'CONTACT', code: 'ATC' }
  };

  const activePt = nodeCoords[activeRegion] || nodeCoords.home;
  const prevPt = previousRegion ? nodeCoords[previousRegion] : null;
  const fromPt = prevPt ?? activePt;
  const controlX = fromPt.x === activePt.x ? activePt.x + 17 : (fromPt.x + activePt.x) / 2;
  const controlY = fromPt.x === activePt.x
    ? (fromPt.y + activePt.y) / 2
    : Math.min(fromPt.y, activePt.y) - 18;

  let planeX = activePt.x;
  let planeY = activePt.y;
  let planeHeading = headingDeg;
  if (prevPt && flightProgress < 1) {
    const t = flightProgress;
    const inv = 1 - t;
    planeX = inv * inv * prevPt.x + 2 * inv * t * controlX + t * t * activePt.x;
    planeY = inv * inv * prevPt.y + 2 * inv * t * controlY + t * t * activePt.y;
    const dx = inv * (controlX - prevPt.x) + t * (activePt.x - controlX);
    const dy = inv * (controlY - prevPt.y) + t * (activePt.y - controlY);
    planeHeading = Math.atan2(dx, -dy) * 180 / Math.PI;
  }
  const cyanHex = isLight ? '#0284C7' : '#38BDF8';
  const emeraldHex = isLight ? '#059669' : '#10B981';

  return (
    <div data-no-drag="true" className="relative z-40 flex flex-col items-end">
      {/* Radar visibility is shared across all regions. */}
      <button
        type="button"
        onClick={() => {
          soundFX.playHover();
          setRadarOpen((v) => !v);
        }}
        aria-expanded={radarOpen}
        aria-controls="airspace-radar"
        aria-label={t("Toggle radar map")}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono shadow-lg transition-colors ${
          isLight
            ? 'border-sky-600/35 bg-white/90 text-sky-700'
            : 'border-sky-400/35 bg-[#0A1428]/90 text-sky-300'
        }`}
      >
        <Radar
          className={`w-3.5 h-3.5 animate-spin ${isLight ? 'text-sky-600' : 'text-sky-400'}`}
          style={{ animationDuration: '6s' }}
        />
        <span className="hidden min-[380px]:inline">RADAR</span>
      </button>

      {/* Radar Display Panel */}
      <div
        id="airspace-radar"
        className={`${
          radarOpen ? 'block mt-2' : 'hidden'
        } max-sm:absolute max-sm:right-0 max-sm:top-full max-sm:mt-14 w-[212px] rounded-xl border backdrop-blur-xl p-2.5 transition-colors duration-300 ${
          isLight
            ? 'border-sky-600/30 bg-white/90 shadow-[0_12px_36px_rgba(15,23,42,0.12)]'
            : 'border-sky-400/30 bg-[#071022]/90 shadow-[0_12px_40px_rgba(0,0,0,0.65)]'
        }`}
      >
        <div
          className={`flex items-center justify-between border-b pb-1.5 mb-1.5 font-mono text-[10px] ${
            isLight ? 'border-sky-600/15' : 'border-sky-400/15'
          }`}
        >
          <span className={`${isLight ? 'text-sky-700' : 'text-sky-400'} font-semibold flex items-center gap-1`}>
            <span className={`h-1.5 w-1.5 rounded-full animate-pulse ${isLight ? 'bg-emerald-600' : 'bg-emerald-400'}`} />
            {t("B787 ND // AIRSPACE")}
          </span>
          <span className={isLight ? 'text-slate-600' : 'text-slate-400'}>{REGIONS[activeRegion].sectorCode}</span>
        </div>

        <div
          className={`relative w-full h-[196px] rounded-lg border overflow-hidden transition-colors ${
            isLight ? 'bg-[#E6F0FA] border-sky-600/20' : 'bg-[#040914] border-sky-400/15'
          }`}
        >
          <svg viewBox="0 0 210 214" className="w-full h-full select-none">
            <defs>
              <radialGradient id="ndRadarGlow" cx="50%" cy="45%" r="55%">
                <stop offset="0%" stopColor={isLight ? 'rgba(2,132,199,0.16)' : 'rgba(56,189,248,0.18)'} />
                <stop offset="100%" stopColor={isLight ? 'rgba(230,240,250,0)' : 'rgba(5,10,20,0)'} />
              </radialGradient>
            </defs>

            {/* Concentric Radar Range Rings */}
            <circle
              cx="105"
              cy="95"
              r="88"
              fill="url(#ndRadarGlow)"
              stroke={isLight ? 'rgba(2,132,199,0.22)' : 'rgba(56,189,248,0.12)'}
              strokeDasharray="2 3"
            />
            <circle
              cx="105"
              cy="95"
              r="56"
              fill="none"
              stroke={isLight ? 'rgba(2,132,199,0.18)' : 'rgba(56,189,248,0.11)'}
              strokeDasharray="2 3"
            />

            {/* Synchronized Mini-Map Pole-Convergent Graticule Meridians & Curved Parallels */}
            <path d="M 105 8 L 105 206" stroke={isLight ? 'rgba(2,132,199,0.24)' : 'rgba(56,189,248,0.16)'} strokeWidth="0.8" />
            <path d="M 105 8 Q 62 105 105 206" fill="none" stroke={isLight ? 'rgba(2,132,199,0.19)' : 'rgba(56,189,248,0.13)'} strokeWidth="0.8" />
            <path d="M 105 8 Q 148 105 105 206" fill="none" stroke={isLight ? 'rgba(2,132,199,0.19)' : 'rgba(56,189,248,0.13)'} strokeWidth="0.8" />
            <path d="M 105 8 Q 16 105 105 206" fill="none" stroke={isLight ? 'rgba(2,132,199,0.16)' : 'rgba(56,189,248,0.11)'} strokeWidth="0.8" />
            <path d="M 105 8 Q 194 105 105 206" fill="none" stroke={isLight ? 'rgba(2,132,199,0.16)' : 'rgba(56,189,248,0.11)'} strokeWidth="0.8" />
            {/* Curved Parallels */}
            <path d="M 38 44 Q 105 54 172 44" fill="none" stroke={isLight ? 'rgba(2,132,199,0.18)' : 'rgba(56,189,248,0.12)'} strokeWidth="0.8" />
            <path d="M 14 96 Q 105 104 196 96" fill="none" stroke={isLight ? 'rgba(5,150,105,0.34)' : 'rgba(16,185,129,0.22)'} strokeWidth="0.9" strokeDasharray="3 2" />
            <path d="M 34 150 Q 105 140 176 150" fill="none" stroke={isLight ? 'rgba(2,132,199,0.18)' : 'rgba(56,189,248,0.12)'} strokeWidth="0.8" />

            {/* Stylized Continental Silhouettes Echoing the Main World Map */}
            <path
              d="M 18 52 L 46 46 L 54 64 L 40 84 L 48 102 L 60 118 L 50 148 L 40 138 L 38 110 L 24 88 Z"
              fill={isLight ? 'rgba(182, 208, 235, 0.85)' : 'rgba(22, 48, 88, 0.72)'}
              stroke={isLight ? 'rgba(2, 132, 199, 0.48)' : 'rgba(56, 189, 248, 0.32)'}
              strokeWidth="0.8"
            />
            <path
              d="M 82 18 L 112 14 L 124 26 L 104 36 L 86 30 Z"
              fill={isLight ? 'rgba(182, 208, 235, 0.85)' : 'rgba(22, 48, 88, 0.72)'}
              stroke={isLight ? 'rgba(2, 132, 199, 0.48)' : 'rgba(56, 189, 248, 0.32)'}
              strokeWidth="0.8"
            />
            <path
              d="M 92 52 L 124 48 L 132 68 L 118 82 L 126 104 L 118 144 L 104 148 L 94 118 L 86 96 L 94 76 Z"
              fill={isLight ? 'rgba(182, 208, 235, 0.85)' : 'rgba(22, 48, 88, 0.72)'}
              stroke={isLight ? 'rgba(2, 132, 199, 0.48)' : 'rgba(56, 189, 248, 0.32)'}
              strokeWidth="0.8"
            />
            <path
              d="M 126 130 L 131 134 L 128 144 L 124 140 Z"
              fill={isLight ? 'rgba(182, 208, 235, 0.92)' : 'rgba(22, 48, 88, 0.8)'}
              stroke={isLight ? 'rgba(2, 132, 199, 0.5)' : 'rgba(56, 189, 248, 0.35)'}
              strokeWidth="0.7"
            />
            <path
              d="M 126 48 L 182 52 L 192 74 L 176 96 L 156 102 L 136 86 L 128 68 Z"
              fill={isLight ? 'rgba(182, 208, 235, 0.85)' : 'rgba(22, 48, 88, 0.72)'}
              stroke={isLight ? 'rgba(2, 132, 199, 0.48)' : 'rgba(56, 189, 248, 0.32)'}
              strokeWidth="0.8"
            />
            <path
              d="M 156 126 L 182 124 L 186 142 L 162 144 Z"
              fill={isLight ? 'rgba(182, 208, 235, 0.85)' : 'rgba(22, 48, 88, 0.72)'}
              stroke={isLight ? 'rgba(2, 132, 199, 0.48)' : 'rgba(56, 189, 248, 0.32)'}
              strokeWidth="0.8"
            />
            <path
              d="M 52 192 Q 105 182 158 192 L 148 202 Q 105 196 62 202 Z"
              fill={isLight ? 'rgba(182, 208, 235, 0.85)' : 'rgba(22, 48, 88, 0.72)'}
              stroke={isLight ? 'rgba(79, 70, 229, 0.45)' : 'rgba(99, 102, 241, 0.36)'}
              strokeWidth="0.8"
            />

            {/* Rotating Radar Sweep Line */}
            <g style={{ transformOrigin: '105px 88px', animation: 'radarSpin 9s linear infinite' }}>
              <line
                x1="105"
                y1="88"
                x2="105"
                y2="8"
                stroke={isLight ? 'rgba(2,132,199,0.42)' : 'rgba(56,189,248,0.3)'}
                strokeWidth="1.2"
              />
            </g>

            {/* Curved Great-Circle Airway Connections */}
            <path d="M 34 88 Q 105 74 176 88" fill="none" stroke={isLight ? 'rgba(71,85,105,0.48)' : 'rgba(148,163,184,0.38)'} strokeWidth="1.1" strokeDasharray="3 3" />
            <line x1="105" y1="30" x2="105" y2="188" stroke={isLight ? 'rgba(71,85,105,0.48)' : 'rgba(148,163,184,0.38)'} strokeWidth="1.1" strokeDasharray="3 3" />
            <path d="M 34 88 Q 60 44 105 30" fill="none" stroke={isLight ? 'rgba(2,132,199,0.28)' : 'rgba(56,189,248,0.18)'} strokeDasharray="2 3" />
            <path d="M 176 88 Q 150 44 105 30" fill="none" stroke={isLight ? 'rgba(2,132,199,0.28)' : 'rgba(56,189,248,0.18)'} strokeDasharray="2 3" />
            <path d="M 34 88 Q 62 130 105 142" fill="none" stroke={isLight ? 'rgba(2,132,199,0.28)' : 'rgba(56,189,248,0.18)'} strokeDasharray="2 3" />
            <path d="M 176 88 Q 148 130 105 142" fill="none" stroke={isLight ? 'rgba(2,132,199,0.28)' : 'rgba(56,189,248,0.18)'} strokeDasharray="2 3" />

            {/* Active Great-Circle Flight Arc Plot when jumping between regions */}
            {prevPt && prevPt !== activePt && (
              <path
                d={`M ${prevPt.x} ${prevPt.y} Q ${controlX} ${controlY} ${activePt.x} ${activePt.y}`}
                fill="none"
                stroke={cyanHex}
                strokeWidth="1.9"
                strokeDasharray="4 2"
                opacity="0.92"
              />
            )}

            {/* 6 Sector Waypoint Markers */}
            {Object.entries(nodeCoords).map(([id, pt]) => {
              const isCurrent = id === activeRegion;
              return (
                <g
                  key={id}
                  onClick={() => {
                    soundFX.playRadarPing();
                    onNavigate(id);
                  }}
                  onMouseEnter={soundFX.playHover}
                  className="cursor-pointer group"
                >
                  <polygon
                    points={`${pt.x - 15},${pt.y - 7} ${pt.x + 15},${pt.y - 7} ${pt.x + 19},${pt.y} ${pt.x + 15},${pt.y + 7} ${pt.x - 15},${pt.y + 7} ${pt.x - 19},${pt.y}`}
                    fill={
                      isCurrent
                        ? isLight
                          ? 'rgba(2, 132, 199, 0.24)'
                          : 'rgba(56, 189, 248, 0.28)'
                        : isLight
                        ? 'rgba(255, 255, 255, 0.90)'
                        : 'rgba(10, 20, 40, 0.82)'
                    }
                    stroke={isCurrent ? cyanHex : isLight ? 'rgba(2, 132, 199, 0.5)' : 'rgba(56, 189, 248, 0.4)'}
                    strokeWidth={isCurrent ? '1.6' : '1'}
                  />
                  <text
                    x={pt.x}
                    y={pt.y + 17}
                    textAnchor="middle"
                    fill={isCurrent ? cyanHex : isLight ? '#0F172A' : '#CBD5E1'}
                    fontSize="7.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight={isCurrent ? '700' : '600'}
                  >
                    {t(pt.label)}
                  </text>
                  {!isCurrent && <circle cx={pt.x} cy={pt.y} r="2.3" fill={cyanHex} />}
                </g>
              );
            })}

            {/* Pulsing Boeing 787 Aircraft Beacon at Current Region */}
            <g data-radar-plane="true" transform={`translate(${planeX}, ${planeY})`}>
              <circle r="11" fill="none" stroke={emeraldHex} strokeWidth="1" opacity="0.5">
                <animate attributeName="r" values="6;15" dur="1.8s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.8;0" dur="1.8s" repeatCount="indefinite" />
              </circle>
              <g transform={`rotate(${planeHeading})`}>
                <path
                  d="M 0 -6 L 2 -1 L 7 2 L 7 3.5 L 2 2 L 1.5 5.5 L 3.5 7 L 3.5 8 L 0 7 L -3.5 8 L -3.5 7 L -1.5 5.5 L -2 2 L -7 3.5 L -7 2 L -2 -1 Z"
                  fill={emeraldHex}
                />
              </g>
            </g>
          </svg>
        </div>

        <div className={`mt-1.5 flex items-center justify-between text-[9px] font-mono ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
          <span>{t(isLight ? 'DAYLIGHT EFB CHART' : 'SPHERICAL EFB CHART')}</span>
          <span className={isLight ? 'text-emerald-600 font-semibold' : 'text-emerald-400'}>{REGIONS[activeRegion].icao}</span>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 8. PERIMETER DIRECTIONAL WAYPOINT ARROWS (TOP, BOTTOM, LEFT, RIGHT)
// ============================================================================
function PerimeterWaypoints({ activeRegion, onNavigate, soundFX, isLight }) {
  const { t } = useLanguage();
  const current = REGIONS[activeRegion];

  // Determine exact orthogonal grid neighbors + smart lateral jump vectors
  const neighbors = useMemo(() => {
    const up = getRegionAtGrid(current.col, current.row - 1);
    const down = getRegionAtGrid(current.col, current.row + 1);
    const left = getRegionAtGrid(current.col - 1, current.row);
    const right = getRegionAtGrid(current.col + 1, current.row);

    return {
      up:
        up ||
        (activeRegion === 'services' || activeRegion === 'projects' ? REGIONS.awards : null),
      down:
        down ||
        (activeRegion === 'services' || activeRegion === 'projects' ? REGIONS.experience : null),
      left:
        left ||
        ((activeRegion === 'awards' || activeRegion === 'experience' || activeRegion === 'contact')
          ? REGIONS.services
          : null),
      right:
        right ||
        ((activeRegion === 'awards' || activeRegion === 'experience' || activeRegion === 'contact')
          ? REGIONS.projects
          : null)
    };
  }, [activeRegion, current]);

  const btnBase = isLight
    ? 'group pointer-events-auto flex items-center gap-2 rounded-full border border-sky-600/35 bg-white/90 backdrop-blur-md px-3.5 py-1.5 text-[11px] font-mono text-slate-800 shadow-[0_6px_22px_rgba(15,23,42,0.12)] transition-all duration-200 hover:border-sky-600 hover:bg-sky-50 hover:text-sky-700 hover:scale-105 active:scale-95'
    : 'group pointer-events-auto flex items-center gap-2 rounded-full border border-sky-400/30 bg-[#081225]/85 backdrop-blur-md px-3.5 py-1.5 text-[11px] font-mono text-slate-200 shadow-[0_0_20px_rgba(5,10,20,0.8)] transition-all duration-200 hover:border-sky-400 hover:bg-sky-500/15 hover:text-sky-300 hover:scale-105 active:scale-95';

  const iconCls = isLight ? 'text-sky-600' : 'text-sky-400';
  const subLabelCls = isLight ? 'text-sky-700/80' : 'text-sky-400/75';

  return (
    <div data-no-drag="true" className="pointer-events-none fixed inset-0 z-30 hidden lg:block">
      {/* NORTH / TOP */}
      {neighbors.up && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2">
          <button
            type="button"
            onClick={() => onNavigate(neighbors.up.id)}
            onMouseEnter={soundFX.playHover}
            className={btnBase}
          >
            <ChevronUp className={`w-3.5 h-3.5 ${iconCls} group-hover:-translate-y-0.5 transition-transform`} />
            <span className="font-semibold tracking-wider">{t(neighbors.up.shortLabel)}</span>
            <span className={`hidden sm:inline text-[10px] ${subLabelCls}`}>{t("[NORTH •") + ' '}{neighbors.up.flightLevel}]</span>
          </button>
        </div>
      )}

      {/* SOUTH / BOTTOM */}
      {neighbors.down && (
        <div className="absolute bottom-9 sm:bottom-10 left-1/2 -translate-x-1/2">
          <button
            type="button"
            onClick={() => onNavigate(neighbors.down.id)}
            onMouseEnter={soundFX.playHover}
            className={btnBase}
          >
            <ChevronDown className={`w-3.5 h-3.5 ${iconCls} group-hover:translate-y-0.5 transition-transform`} />
            <span className="font-semibold tracking-wider">{t(neighbors.down.shortLabel)}</span>
            <span className={`hidden sm:inline text-[10px] ${subLabelCls}`}>{t("[SOUTH •") + ' '}{neighbors.down.flightLevel}]</span>
          </button>
        </div>
      )}

      {/* WEST / LEFT */}
      {neighbors.left && (
        <div className="absolute left-2 sm:left-3.5 top-1/2 -translate-y-1/2">
          <button
            type="button"
            onClick={() => onNavigate(neighbors.left.id)}
            onMouseEnter={soundFX.playHover}
            className={`${btnBase} flex-col sm:flex-row py-2.5 sm:py-1.5 px-2 sm:px-3`}
          >
            <ChevronLeft className={`w-4 h-4 ${iconCls} group-hover:-translate-x-0.5 transition-transform`} />
            <div className="flex flex-col items-start leading-tight">
              <span className="font-semibold tracking-wider text-[10px] sm:text-[11px] [writing-mode:vertical-rl] sm:[writing-mode:horizontal-tb] rotate-180 sm:rotate-0">
                {t(neighbors.left.shortLabel)}
              </span>
              <span className={`hidden lg:inline text-[9px] ${subLabelCls}`}>{t("WEST")}</span>
            </div>
          </button>
        </div>
      )}

      {/* EAST / RIGHT */}
      {neighbors.right && (
        <div className="absolute right-2 sm:right-3.5 top-1/2 -translate-y-1/2">
          <button
            type="button"
            onClick={() => onNavigate(neighbors.right.id)}
            onMouseEnter={soundFX.playHover}
            className={`${btnBase} flex-col sm:flex-row py-2.5 sm:py-1.5 px-2 sm:px-3`}
          >
            <div className="flex flex-col items-end leading-tight">
              <span className="font-semibold tracking-wider text-[10px] sm:text-[11px] [writing-mode:vertical-rl] sm:[writing-mode:horizontal-tb]">
                {t(neighbors.right.shortLabel)}
              </span>
              <span className={`hidden lg:inline text-[9px] ${subLabelCls}`}>{t("EAST")}</span>
            </div>
            <ChevronRight className={`w-4 h-4 ${iconCls} group-hover:translate-x-0.5 transition-transform`} />
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 9. REGION 1: HOME (THE CAPITAL — HUB) [0, 0]
// ============================================================================
function HomeRegion({ onNavigate, soundFX, isLight }) {
  const { t } = useLanguage();
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [activeDomain, setActiveDomain] = useState(PORTFOLIO_CONFIG.domains[0]);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setParallax({ x: nx * 14, y: ny * 14 });
  };

  return (
    <section
      onMouseMove={handleMouseMove}
      className="relative w-screen h-dvh overflow-y-auto overscroll-contain grid max-sm:[clip-path:inset(80px_0_52px)] sm:max-lg:[clip-path:inset(105px_0_0)] px-5 sm:px-16 lg:px-24 pt-24 sm:pt-28 lg:pt-20 pb-20"
    >
      <div className="w-full max-w-6xl m-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        {/* Left Hero Identity */}
        <div className="lg:col-span-7 flex flex-col justify-center space-y-3.5 sm:space-y-4">
          <div
            className={`inline-flex items-center gap-2.5 self-start rounded-full border px-3.5 py-1 text-[11px] font-mono ${
              isLight
                ? 'border-sky-600/35 bg-sky-500/10 text-sky-800'
                : 'border-sky-400/30 bg-sky-500/10 text-sky-300'
            }`}
          >
            <span className={`h-2 w-2 rounded-full animate-ping ${isLight ? 'bg-emerald-600' : 'bg-emerald-400'}`} />
            <span>{t("CALLSIGN:") + ' '}{PORTFOLIO_CONFIG.callsign}{' ' + t("// END-TO-END IT & AI DELIVERY")}</span>
          </div>

          <div>
            <p className={`font-mono text-xs sm:text-sm tracking-[0.25em] uppercase mb-1 ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}`}>
              {PORTFOLIO_CONFIG.name}
            </p>
            <h1
              className={`text-2xl sm:text-4xl xl:text-5xl font-bold tracking-tight leading-[1.1] ${
                isLight ? 'text-slate-900' : 'text-slate-50'
              }`}
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              {t(PORTFOLIO_CONFIG.role.replace(' Consultant', ''))}{' '}
              <span
                className={`bg-gradient-to-r bg-clip-text text-transparent ${
                  isLight ? 'from-sky-600 via-cyan-600 to-indigo-600' : 'from-sky-400 via-cyan-300 to-indigo-400'
                }`}
              >
                {t("Consultant")}
              </span>
            </h1>
          </div>

          <p className={`text-xs sm:text-sm xl:text-base max-w-xl leading-relaxed ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
            “{t(PORTFOLIO_CONFIG.tagline)}”
          </p>

          <p className={`text-xs sm:text-sm max-w-xl leading-relaxed ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
            {t(PORTFOLIO_CONFIG.introduction)}
          </p>

          {/* Interactive Domain Ticker / Badges */}
          <div data-no-drag="true" className="pt-1">
            <div className={`text-[10px] font-mono uppercase tracking-widest mb-2 flex items-center gap-2 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              <Compass className={`w-3.5 h-3.5 ${isLight ? 'text-sky-600' : 'text-sky-400'}`} />
              <span>{t("CONSULTING SERVICES")}</span>
            </div>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {PORTFOLIO_CONFIG.domains.map((dom) => {
                const isSelected = activeDomain.id === dom.id;
                return (
                  <button
                    key={dom.id}
                    type="button"
                    onMouseEnter={() => {
                      soundFX.playHover();
                      setActiveDomain(dom);
                    }}
                    onClick={() => {
                      soundFX.playHover();
                      setActiveDomain(dom);
                    }}
                    className={`px-3 py-1.5 rounded-lg font-mono text-xs transition-all border cursor-pointer ${
                      isSelected
                        ? isLight
                          ? 'border-sky-600 bg-sky-600 text-white shadow-[0_4px_14px_rgba(2,132,199,0.28)]'
                          : 'border-sky-400 bg-sky-400/20 text-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.25)]'
                        : isLight
                        ? 'border-slate-300 bg-white/80 text-slate-700 hover:border-sky-600/50'
                        : 'border-slate-700/80 bg-slate-900/60 text-slate-300 hover:border-sky-400/40'
                    }`}
                  >
                    {t(dom.id)}
                  </button>
                );
              })}
            </div>

            {/* Active Domain Telemetry Readout */}
            <div
              className={`mt-2.5 rounded-lg border px-3.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs ${
                isLight
                  ? 'border-sky-600/25 bg-white/85 text-slate-700 shadow-sm'
                  : 'border-sky-400/20 bg-[#091428]/80 text-slate-300'
              }`}
            >
              <span>
                <strong className={`font-mono mr-2 ${isLight ? 'text-sky-700' : 'text-sky-400'}`}>[{activeDomain.code}]</strong>
                {t(activeDomain.desc)}
              </span>
            </div>
          </div>

          {/* Primary Flight Controls / CTAs */}
          <div data-no-drag="true" className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              onMouseEnter={soundFX.playHover}
              className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                isLight
                  ? 'bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-[0_6px_20px_rgba(2,132,199,0.32)] hover:brightness-110'
                  : 'bg-gradient-to-r from-sky-500 to-indigo-500 text-slate-950 shadow-[0_0_25px_rgba(56,189,248,0.4)] hover:brightness-110'
              }`}
            >
              <Plane className="w-4 h-4" />
              <span>{t("Tell me about your idea")}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              onMouseEnter={soundFX.playHover}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                isLight
                  ? 'border-sky-600/40 bg-white/85 text-sky-700 hover:bg-sky-50'
                  : 'border-sky-400/40 bg-slate-900/70 text-sky-300 hover:bg-sky-400/15'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>{t("Inspect Flight Logs")}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('services')}
              onMouseEnter={soundFX.playHover}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-mono transition-all cursor-pointer ${
                isLight
                  ? 'border-emerald-600/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20'
                  : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
              }`}
            >
              <Radio className="w-4 h-4" />
              <span>{t("Explore services")}</span>
            </button>
          </div>
        </div>

        {/* Right Interactive Boeing 787 Dreamliner Flight-Deck Radar Visual */}
        <div className="hidden lg:flex lg:col-span-5 items-center justify-center">
          <CockpitPanel className="w-full max-w-[410px] aspect-square p-5 flex flex-col justify-between overflow-hidden" glow>
            <div className={`flex items-center justify-between text-[11px] font-mono ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              <span className={isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}>PFD // B787 DREAMLINER</span>
              
            </div>

            {/* Parallax Wireframe Globe & 787 Silhouette */}
            <div className="relative flex-1 flex items-center justify-center my-2">
              <svg
                viewBox="0 0 300 300"
                className="w-full h-full max-h-[295px]"
                style={{
                  transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0)`,
                  transition: 'transform 120ms ease-out'
                }}
              >
                <defs>
                  <linearGradient id="b787WingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={isLight ? '#0284C7' : '#38BDF8'} />
                    <stop offset="100%" stopColor={isLight ? '#4F46E5' : '#6366F1'} />
                  </linearGradient>
                </defs>

                {/* Outer Avionics Compass Ring */}
                <circle
                  cx="150"
                  cy="150"
                  r="132"
                  fill="none"
                  stroke={isLight ? 'rgba(2,132,199,0.32)' : 'rgba(56,189,248,0.22)'}
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <circle
                  cx="150"
                  cy="150"
                  r="108"
                  fill="none"
                  stroke={isLight ? 'rgba(79,70,229,0.28)' : 'rgba(99,102,241,0.22)'}
                  strokeWidth="1"
                />
                <circle
                  cx="150"
                  cy="150"
                  r="78"
                  fill={isLight ? 'rgba(2,132,199,0.06)' : 'rgba(56,189,248,0.04)'}
                  stroke={isLight ? 'rgba(2,132,199,0.26)' : 'rgba(56,189,248,0.18)'}
                  strokeWidth="1"
                />

                {/* Globe Lat/Long Wireframe Arcs */}
                <ellipse cx="150" cy="150" rx="108" ry="42" fill="none" stroke={isLight ? 'rgba(2,132,199,0.24)' : 'rgba(56,189,248,0.16)'} />
                <ellipse cx="150" cy="150" rx="42" ry="108" fill="none" stroke={isLight ? 'rgba(2,132,199,0.24)' : 'rgba(56,189,248,0.16)'} />
                <line x1="18" y1="150" x2="282" y2="150" stroke={isLight ? 'rgba(2,132,199,0.28)' : 'rgba(56,189,248,0.2)'} />
                <line x1="150" y1="18" x2="150" y2="282" stroke={isLight ? 'rgba(2,132,199,0.28)' : 'rgba(56,189,248,0.2)'} />

                {/* Great Circle Flight Arcs */}
                <path
                  d="M 58 175 Q 150 65 242 135"
                  fill="none"
                  stroke={isLight ? '#0284C7' : '#38BDF8'}
                  strokeWidth="1.6"
                  strokeDasharray="5 3"
                />
                <circle cx="58" cy="175" r="3.5" fill={isLight ? '#0284C7' : '#38BDF8'} />
                <circle cx="242" cy="135" r="3.5" fill={isLight ? '#059669' : '#10B981'} />

                {/* Stylized Swept-Wing Boeing 787 Dreamliner Planform Silhouette */}
                <g
                  transform={`translate(${parallax.x * 0.45}, ${parallax.y * 0.45})`}
                  style={{
                    filter: isLight
                      ? 'drop-shadow(0 6px 14px rgba(2,132,199,0.28))'
                      : 'drop-shadow(0 0 12px rgba(56,189,248,0.45))'
                  }}
                >
                  <path
                    d="M150 58
                       C154 58, 157 68, 157 82
                       L157 124
                       L244 174
                       L244 182
                       L157 154
                       L156 206
                       L186 226
                       L186 233
                       L150 220
                       L114 233
                       L114 226
                       L144 206
                       L143 154
                       L56 182
                       L56 174
                       L143 124
                       L143 82
                       C143 68, 146 58, 150 58 Z"
                    fill={isLight ? 'rgba(240, 249, 255, 0.96)' : 'rgba(14, 24, 44, 0.92)'}
                    stroke="url(#b787WingGrad)"
                    strokeWidth="2"
                  />
                  {/* Twin High-Bypass Turbofan Nacelles */}
                  <rect x="108" y="136" width="8" height="18" rx="3" fill={isLight ? '#0284C7' : '#38BDF8'} opacity="0.85" />
                  <rect x="184" y="136" width="8" height="18" rx="3" fill={isLight ? '#0284C7' : '#38BDF8'} opacity="0.85" />
                </g>

                {/* HUD Artificial Horizon Pitch Ladder */}
                <line x1="115" y1="115" x2="132" y2="115" stroke={isLight ? '#059669' : '#10B981'} strokeWidth="1.5" />
                <line x1="168" y1="115" x2="185" y2="115" stroke={isLight ? '#059669' : '#10B981'} strokeWidth="1.5" />
                <line x1="122" y1="185" x2="135" y2="185" stroke={isLight ? '#059669' : '#10B981'} strokeWidth="1.5" />
                <line x1="165" y1="185" x2="178" y2="185" stroke={isLight ? '#059669' : '#10B981'} strokeWidth="1.5" />
              </svg>
            </div>

            <div className={`grid grid-cols-3 gap-2 border-t pt-2.5 text-[10px] font-mono ${isLight ? 'border-sky-600/20' : 'border-sky-400/15'}`}>
              <div>
                <span className="text-slate-500 block">{t("SYSTEMS")}</span>
                <span className={`${isLight ? 'text-emerald-600' : 'text-emerald-400'} font-semibold`}>{t("ALL NOMINAL")}</span>
              </div>
              <div>
                <span className="text-slate-500 block">NAVIGATION</span>
                <span className={`${isLight ? 'text-sky-700' : 'text-sky-300'} font-semibold`}>{t("DRAG / ARROWS")}</span>
              </div>
              <div className="text-right">
                <span className="text-slate-500 block">{t("AIRFRAME")}</span>
                <span className={`${isLight ? 'text-indigo-600' : 'text-indigo-300'} font-semibold`}>B787-9 HUD</span>
              </div>
            </div>
          </CockpitPanel>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 10. REGION 2: SERVICES ("FLIGHT PLAN — WHAT I CAN DO") [-1, 0]
// ============================================================================
function ServicesRegion({ onNavigate, soundFX, isLight }) {
  const { t } = useLanguage();
  return (
    <section className="relative w-screen h-dvh overflow-y-auto overscroll-contain grid max-sm:[clip-path:inset(80px_0_52px)] sm:max-lg:[clip-path:inset(105px_0_0)] px-5 sm:px-16 lg:px-24 pt-24 sm:pt-28 lg:pt-20 pb-20">
      <div className="w-full max-w-6xl m-auto flex flex-col gap-3.5 sm:gap-4">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className={`font-mono text-[11px] tracking-widest uppercase ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}`}>
              {t("SECTOR WST-02 // END-TO-END CAPABILITIES")}
            </div>
            <h2
              className={`text-xl sm:text-3xl font-bold ${isLight ? 'text-slate-900' : 'text-slate-50'}`}
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              {t("Flight Plan — What I Can Do")}
            </h2>
          </div>
          <p className={`text-xs max-w-md ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            {t("From assessing an idea and mapping the process to building, deploying and training your team.")}
          </p>
        </div>

        {/* 2x2 Bento Grid */}
        <div data-no-drag="true" className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {SERVICES_DATA.map((srv) => {
            const Icon = srv.icon;
            return (
              <CockpitPanel
                key={srv.id}
                onMouseEnter={soundFX.playHover}
                className="p-4 sm:p-5 flex flex-col justify-between group hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono text-[10px] border px-2.5 py-0.5 rounded ${
                        isLight
                          ? 'text-sky-700 bg-sky-500/10 border-sky-600/30 font-semibold'
                          : 'text-sky-400 bg-sky-500/10 border-sky-400/25'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {srv.id} // {t(srv.tag)}
                    </span>
                  </div>

                  <h3
                    className={`text-base sm:text-lg font-bold transition-colors mb-1.5 ${
                      isLight ? 'text-slate-900 group-hover:text-sky-700' : 'text-slate-100 group-hover:text-sky-300'
                    }`}
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    {t(srv.title)}
                  </h3>
                  <p className={`text-xs leading-relaxed mb-3 ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>{t(srv.desc)}</p>
                </div>

                <div className={`flex flex-wrap gap-1.5 pt-2 border-t ${isLight ? 'border-sky-600/15' : 'border-sky-400/15'}`}>
                  {srv.deliverables.map((item) => (
                    <span
                      key={item}
                      className={`text-[10px] font-mono border px-2 py-0.5 rounded ${
                        isLight
                          ? 'text-slate-700 bg-slate-100/90 border-slate-300'
                          : 'text-slate-300 bg-slate-900/80 border-slate-700/80'
                      }`}
                    >
                      {t(item)}
                    </span>
                  ))}
                </div>
              </CockpitPanel>
            );
          })}
        </div>

        {/* Bottom Methodology Strip + High-Contrast Contact CTA */}
        <CockpitPanel data-no-drag="true" className="p-3 sm:px-5 sm:py-3.5 flex flex-col lg:flex-row items-center justify-between gap-3">
          <div className={`flex flex-wrap items-center justify-center lg:justify-start gap-2 text-[10px] sm:text-xs font-mono ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
            <span className={`${isLight ? 'text-sky-700' : 'text-sky-400'} font-semibold`}>{t("DELIVERY VECTOR:")}</span>
            <span>{t("01 DISCOVERY & FEASIBILITY")}</span>
            <span className={isLight ? 'text-sky-600' : 'text-sky-400'}>→</span>
            <span>{t("02 PROCESS MODELING")}</span>
            <span className={isLight ? 'text-sky-600' : 'text-sky-400'}>→</span>
            <span>{t("03 BUILD & INTEGRATE")}</span>
            <span className={isLight ? 'text-sky-600' : 'text-sky-400'}>→</span>
            <span className={`${isLight ? 'text-emerald-600 font-semibold' : 'text-emerald-400'}`}>{t("04 DEPLOY & TRAIN")}</span>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('contact')}
            onMouseEnter={soundFX.playHover}
            className={`shrink-0 flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              isLight
                ? 'bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-[0_6px_20px_rgba(2,132,199,0.32)] hover:brightness-110'
                : 'bg-gradient-to-r from-sky-400 to-indigo-500 text-slate-950 shadow-[0_0_24px_rgba(56,189,248,0.45)] hover:brightness-110'
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>{t("Tell me about your idea")}</span>
          </button>
        </CockpitPanel>
      </div>
    </section>
  );
}

// ============================================================================
// 11. REGION 3: PROJECTS ("HANGAR / FLIGHT LOGS") [1, 0]
// ============================================================================
function CockpitDialog({ titleId, onClose, children }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      data-no-drag="true"
      className="m-auto max-h-[90dvh] w-[min(94vw,42rem)] overflow-y-auto rounded-xl bg-transparent text-[var(--fg)] backdrop:bg-slate-950/75 backdrop:backdrop-blur-sm"
    >
      {children}
    </dialog>
  );
}

function ProjectsRegion({ soundFX, isLight, openPanel }) {
  const { t } = useLanguage();
  const [selectedDomain, setSelectedDomain] = useState('ALL');
  const [activeProject, setActiveProject] = useState(null);

  const filterOptions = ['ALL', 'Automation', 'Development', 'Infrastructure', 'AI', 'Travel'];

  const filteredProjects = useMemo(() => {
    if (selectedDomain === 'ALL') return PROJECTS_DATA;
    return PROJECTS_DATA.filter((p) => p.domains.includes(selectedDomain));
  }, [selectedDomain]);

  return (
    <section className="relative w-screen h-dvh overflow-y-auto overscroll-contain grid max-sm:[clip-path:inset(80px_0_52px)] sm:max-lg:[clip-path:inset(105px_0_0)] px-5 sm:px-16 lg:px-24 pt-24 sm:pt-28 lg:pt-20 pb-20">
      <div className="w-full max-w-6xl m-auto flex flex-col gap-3.5">
        {/* Top Header + Domain Filter Pills */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <div className={`font-mono text-[11px] tracking-widest uppercase ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}`}>
              {t("SECTOR EST-03 // SELECTED PROJECTS")}
            </div>
            <h2
              className={`text-xl sm:text-3xl font-bold ${isLight ? 'text-slate-900' : 'text-slate-50'}`}
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              {t("Hangar — Mission Flight Logs")}
            </h2>
          </div>

          {/* Domain Filter Bar */}
          <div data-no-drag="true" className="flex flex-wrap gap-1.5">
            {filterOptions.map((dom) => (
              <button
                key={dom}
                type="button"
                onClick={() => {
                  soundFX.playHover();
                  setSelectedDomain(dom);
                }}
                className={`px-2.5 py-1 rounded-lg font-mono text-[11px] transition-all cursor-pointer border ${
                  selectedDomain === dom
                    ? isLight
                      ? 'border-sky-600 bg-sky-600 text-white shadow-sm'
                      : 'border-sky-400 bg-sky-400/20 text-sky-200'
                    : isLight
                    ? 'border-slate-300 bg-white/85 text-slate-600 hover:text-slate-900 hover:border-sky-600/40'
                    : 'border-slate-700/80 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                }`}
              >
                {t(dom)}
              </button>
            ))}
          </div>
        </div>

        {/* Responsive Dossier Cards Showcase */}
        <div
          data-no-drag="true"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-3.5"
        >
          {filteredProjects.map((proj) => (
            <CockpitPanel
              key={proj.id}
              onClick={() => {
                soundFX.playConfirm();
                setActiveProject(proj);
              }}
              onMouseEnter={soundFX.playHover}
              className="p-4 flex flex-col justify-between cursor-pointer group hover:-translate-y-1"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono mb-2">
                  <span className={`${isLight ? 'text-sky-700' : 'text-sky-400'} font-semibold`}>{proj.id}</span>
                  <div className="flex gap-1">
                    {proj.domains.map((d) => (
                      <span
                        key={d}
                        className={`px-1.5 py-0.5 rounded border ${
                          isLight
                            ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                            : 'bg-indigo-500/15 border-indigo-400/30 text-indigo-300'
                        }`}
                      >
                        {t(d)}
                      </span>
                    ))}
                  </div>
                </div>

                <h3
                  className={`text-sm sm:text-base font-bold transition-colors leading-snug mb-1.5 ${
                    isLight ? 'text-slate-900 group-hover:text-sky-700' : 'text-slate-100 group-hover:text-sky-300'
                  }`}
                  style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                >
                  {t(proj.title)}
                </h3>

                <p className={`text-[11px] sm:text-xs line-clamp-2 mb-3 ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                  {t(proj.summary)}
                </p>
              </div>

              <div>
                <div
                  className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 mb-2.5 ${
                    isLight
                      ? 'bg-sky-50/90 border-sky-600/20'
                      : 'bg-[#071020]/90 border-sky-400/15'
                  }`}
                >
                  <span className={`font-mono text-[11px] font-semibold ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`}>
                    {t(proj.domains[0])}
                  </span>
                  <span className={`font-mono text-[10px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    {proj.year}
                  </span>
                </div>

                <div className={`flex items-center justify-between text-[10px] font-mono ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  <div className="flex flex-wrap gap-1 truncate max-w-[75%]">
                    {proj.stack.slice(0, 3).map((tech) => (
                      <span key={tech} className={isLight ? 'text-slate-700' : 'text-slate-300'}>
                        #{t(tech)}
                      </span>
                    ))}
                  </div>
                  <span className={`${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'} flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform`}>
                    {t("INSPECT") + ' '}<ArrowUpRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </CockpitPanel>
          ))}
        </div>
      </div>

      {/* Glass-Cockpit HUD Case Study Dossier Modal */}
      {activeProject && (
        <CockpitDialog titleId="project-title" onClose={() => setActiveProject(null)}>
          <div className="w-full">
            <CockpitPanel glow className="p-5 sm:p-6">
              <div className={`flex items-start justify-between gap-4 border-b pb-3 mb-4 ${isLight ? 'border-sky-600/20' : 'border-sky-400/20'}`}>
                <div>
                  <div className={`flex items-center gap-2 font-mono text-xs mb-1 ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}`}>
                    <span>{t("MISSION DOSSIER //") + ' '}{activeProject.id}</span>
                    <span aria-hidden="true">•</span>
                    <span className={isLight ? 'text-emerald-600' : 'text-emerald-400'}>{t(activeProject.domains[0])}</span>
                  </div>
                  <h3 id="project-title"
                    className={`text-lg sm:text-2xl font-bold ${isLight ? 'text-slate-900' : 'text-slate-50'}`}
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    {t(activeProject.title)}
                  </h3>
                  <p className={`text-xs font-mono mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    {t(activeProject.client)} · {activeProject.year}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveProject(null)}
                  aria-label={t("Close project")}
                  className={`p-1.5 rounded-lg border cursor-pointer ${
                    isLight
                      ? 'border-slate-300 text-slate-600 hover:text-slate-900 hover:border-sky-600'
                      : 'border-slate-700 text-slate-400 hover:text-white hover:border-sky-400'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className={`space-y-3 text-xs sm:text-sm ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                <div>
                  <span className={`font-mono text-[11px] uppercase block mb-0.5 ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}`}>
                    {t("01 // Operational Challenge")}
                  </span>
                  <p>{t(activeProject.problem)}</p>
                </div>

                <div>
                  <span className={`font-mono text-[11px] uppercase block mb-0.5 ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}`}>
                    {t("02 // Technical Architecture Blueprint")}
                  </span>
                  <p
                    className={`font-mono text-xs border rounded-lg p-2.5 ${
                      isLight
                        ? 'text-indigo-900 bg-indigo-50/90 border-indigo-300'
                        : 'text-indigo-200 bg-indigo-950/40 border-indigo-400/25'
                    }`}
                  >
                    {t(activeProject.architecture)}
                  </p>
                </div>

                <div>
                  <span className={`font-mono text-[11px] uppercase block mb-1 ${isLight ? 'text-emerald-700 font-semibold' : 'text-emerald-400'}`}>
                    {t("03 // Deliverables")}
                  </span>
                  <ul className="space-y-1">
                    {activeProject.outcomes.map((out) => (
                      <li key={out} className={`flex items-start gap-2 text-xs ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                        <Check className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />
                        <span>{t(out)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={`pt-2 border-t flex flex-wrap items-center justify-between gap-2 ${isLight ? 'border-sky-600/20' : 'border-sky-400/15'}`}>
                  <div className="flex flex-wrap gap-1.5">
                    {activeProject.stack.map((s) => (
                      <span
                        key={s}
                        className={`px-2 py-0.5 rounded border font-mono text-[11px] ${
                          isLight
                            ? 'bg-sky-50 border-sky-600/30 text-sky-800'
                            : 'bg-slate-900 border-sky-400/25 text-sky-300'
                        }`}
                      >
                        {t(s)}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
                    {activeProject.link && (
                      <a className="underline" href={activeProject.link} target="_blank" rel="noreferrer">{t("Live site")}</a>
                    )}
                    {activeProject.repository && (
                      <a className="underline" href={activeProject.repository} target="_blank" rel="noreferrer">{t("Source code")}</a>
                    )}
                    {activeProject.assistant && (
                      <button type="button" className="cursor-pointer underline" onClick={() => {
                        setActiveProject(null);
                        openPanel('daiky');
                      }}>{t("Open Daiky")}</button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveProject(null)}
                    className={`px-4 py-1.5 rounded-lg border text-xs font-mono cursor-pointer ${
                      isLight
                        ? 'bg-sky-600 text-white border-sky-600 hover:bg-sky-700'
                        : 'bg-sky-500/20 border-sky-400 text-sky-200 hover:bg-sky-500/30'
                    }`}
                  >
                    {t("CLOSE DOSSIER")}
                  </button>
                </div>
              </div>
            </CockpitPanel>
          </div>
        </CockpitDialog>
      )}
    </section>
  );
}

// ============================================================================
// 12. REGION 4: SKILLS, EDU & EXPERIENCE ("BLACK BOX / FLIGHT HOURS") [0, 1]
// ============================================================================
function ExperienceRegion({ soundFX, isLight }) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('skills');
  const [selectedExp, setSelectedExp] = useState(EXPERIENCE_LOG[0]);

  const tabs = [
    { id: 'skills', label: '[01] SKILLS RADAR', icon: Cpu },
    { id: 'experience', label: '[02] FLIGHT HOURS (EXP)', icon: Briefcase },
    { id: 'education', label: '[03] EDUCATION', icon: GraduationCap }
  ];

  return (
    <section className="relative w-screen h-dvh overflow-y-auto overscroll-contain grid max-sm:[clip-path:inset(80px_0_52px)] sm:max-lg:[clip-path:inset(105px_0_0)] px-5 sm:px-16 lg:px-24 pt-24 sm:pt-28 lg:pt-20 pb-20">
      <div className="w-full max-w-6xl m-auto flex flex-col gap-3.5">
        {/* Header + Cockpit Dashboard Tabs */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <div className={`font-mono text-[11px] tracking-widest uppercase ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}`}>
              {t("SECTOR STH-04 // TELEMETRY RECORDER & CREDENTIALS")}
            </div>
            <h2
              className={`text-xl sm:text-3xl font-bold ${isLight ? 'text-slate-900' : 'text-slate-50'}`}
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              {t("Black Box — Skills & Flight Hours")}
            </h2>
          </div>

          <div data-no-drag="true" className="flex flex-wrap gap-1.5">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isCurrent = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundFX.playHover();
                    setActiveTab(tab.id);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-xs transition-all cursor-pointer border ${
                    isCurrent
                      ? isLight
                        ? 'border-sky-600 bg-sky-600 text-white shadow-[0_4px_14px_rgba(2,132,199,0.28)]'
                        : 'border-sky-400 bg-sky-500/20 text-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.2)]'
                      : isLight
                      ? 'border-slate-300 bg-white/85 text-slate-600 hover:text-slate-900'
                      : 'border-slate-700/80 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t(tab.label)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: SKILLS RADAR MATRIX */}
        {activeTab === 'skills' && (
          <div data-no-drag="true" className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {SKILLS_MATRIX.map((group) => (
              <CockpitPanel key={group.code} className="p-4 flex flex-col justify-between">
                <div>
                  <div className={`flex items-center justify-between text-[10px] font-mono mb-2 ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}`}>
                    <span>{group.code}</span>
                  </div>
                  <h3
                    className={`text-base font-bold mb-3 ${isLight ? 'text-slate-900' : 'text-slate-100'}`}
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    {t(group.category)}
                  </h3>

                  <ul className={`space-y-2.5 text-xs ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
                    {group.items.map((skill) => (
                      <li key={skill} className="flex items-center gap-2">
                        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                        {t(skill)}
                      </li>
                    ))}
                  </ul>
                </div>
              </CockpitPanel>
            ))}
          </div>
        )}

        {/* TAB 2: PROFESSIONAL EXPERIENCE TIMELINE */}
        {activeTab === 'experience' && (
          <div data-no-drag="true" className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Left Selectable Flight Log List */}
            <div className="lg:col-span-5 flex flex-col gap-2">
              {EXPERIENCE_LOG.map((item) => {
                const isSelected = selectedExp.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      soundFX.playHover();
                      setSelectedExp(item);
                    }}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? isLight
                          ? 'border-sky-600 bg-sky-50/95 shadow-[0_6px_20px_rgba(2,132,199,0.16)]'
                          : 'border-sky-400 bg-sky-500/15 shadow-[0_0_20px_rgba(56,189,248,0.15)]'
                        : isLight
                        ? 'border-sky-600/20 bg-white/80 hover:border-sky-600/45'
                        : 'border-sky-400/15 bg-[#0C162B]/75 hover:border-sky-400/40'
                    }`}
                  >
                    <div className={`flex items-center justify-between font-mono text-[10px] mb-0.5 ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}`}>
                      <span>{t(item.period)}</span>
                    </div>
                    <div className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>{t(item.role)}</div>
                    <div className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>{item.org}</div>
                  </button>
                );
              })}
            </div>

            {/* Right Detailed Flight Recorder Inspector */}
            <div className="lg:col-span-7">
              <CockpitPanel glow className="h-full p-5 flex flex-col justify-between">
                <div>
                  <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 mb-4 ${isLight ? 'border-sky-600/20' : 'border-sky-400/20'}`}>
                    <div>
                      <span className={`font-mono text-xs ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}`}>
                        {selectedExp.id} // {t(selectedExp.period)}
                      </span>
                      <h3
                        className={`text-lg sm:text-xl font-bold mt-0.5 ${isLight ? 'text-slate-900' : 'text-slate-50'}`}
                        style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                      >
                        {t(selectedExp.role)}
                      </h3>
                      <p className={`text-xs sm:text-sm ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>{selectedExp.org}</p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-lg border font-mono text-xs ${
                        isLight
                          ? 'bg-emerald-50 border-emerald-600/35 text-emerald-700 font-semibold'
                          : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                      }`}
                    >
                      {t(selectedExp.sector)}
                    </span>
                  </div>

                  <div className={`font-mono text-[11px] mb-3 ${isLight ? 'text-indigo-700 font-semibold' : 'text-indigo-300'}`}>
                    {t("OPERATIONAL SECTORS:") + ' '}{t(selectedExp.sector)}
                  </div>

                  <ul className="space-y-2.5">
                    {selectedExp.highlights.map((hl) => (
                      <li
                        key={hl}
                        className={`flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed ${
                          isLight ? 'text-slate-700' : 'text-slate-200'
                        }`}
                      >
                        <span className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${isLight ? 'bg-sky-600' : 'bg-sky-400'}`} />
                        <span>{t(hl)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={`mt-4 pt-3 border-t flex items-center justify-between text-[11px] font-mono ${isLight ? 'border-sky-600/15 text-slate-600' : 'border-sky-400/15 text-slate-400'}`}>
                  <span>{t("EXPERIENCE LOG")}</span>
                </div>
              </CockpitPanel>
            </div>
          </div>
        )}

        {/* TAB 3: EDUCATION & TRAINING */}
        {activeTab === 'education' && (
          <div data-no-drag="true" className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {EDUCATION_DATA.map((edu) => (
              <CockpitPanel key={edu.code} className="p-4 sm:p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between font-mono text-[10px] mb-2">
                    <span
                      className={`px-2 py-0.5 rounded border ${
                        isLight
                          ? 'bg-sky-50 border-sky-600/30 text-sky-800 font-semibold'
                          : 'bg-sky-500/15 border-sky-400/30 text-sky-300'
                      }`}
                    >
                      {t(edu.type)} // {edu.code}
                    </span>
                    <span className={`font-semibold ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`}>{t(edu.year)}</span>
                  </div>
                  <h3
                    className={`text-base sm:text-lg font-bold mb-1 ${isLight ? 'text-slate-900' : 'text-slate-100'}`}
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    {t(edu.title)}
                  </h3>
                  <p className={`text-xs font-mono mb-2 ${isLight ? 'text-indigo-700 font-medium' : 'text-indigo-300'}`}>{edu.issuer}</p>
                  <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>{t(edu.detail)}</p>
                </div>
              </CockpitPanel>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

// ============================================================================
// 13. REGION 5: AWARDS ("HONORS & COMMENDATIONS") [0, -1]
// ============================================================================
function AwardsRegion({ soundFX, isLight }) {
  const { t } = useLanguage();
  const [inspectedAward, setInspectedAward] = useState(null);

  return (
    <section className="relative w-screen h-dvh overflow-y-auto overscroll-contain grid max-sm:[clip-path:inset(80px_0_52px)] sm:max-lg:[clip-path:inset(105px_0_0)] px-5 sm:px-16 lg:px-24 pt-24 sm:pt-28 lg:pt-20 pb-20">
      <div className="w-full max-w-6xl m-auto flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className={`font-mono text-[11px] tracking-widest uppercase ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}`}>
              {t("SECTOR NTH-01 // AWARDS & RECOGNITION")}
            </div>
            <h2
              className={`text-xl sm:text-3xl font-bold ${isLight ? 'text-slate-900' : 'text-slate-50'}`}
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              {t("Honors & Commendations")}
            </h2>
          </div>
          <p className={`text-xs font-mono ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            {t("CLICK ANY CLEARANCE BADGE TO INSPECT OFFICIAL CITATION")}
          </p>
        </div>

        <div data-no-drag="true" className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
          {AWARDS_DATA.map((awd) => (
            <CockpitPanel
              key={awd.id}
              onClick={() => {
                soundFX.playConfirm();
                setInspectedAward(awd);
              }}
              onMouseEnter={soundFX.playHover}
              className="p-4 sm:p-5 cursor-pointer group overflow-hidden hover:-translate-y-0.5"
            >
              {/* Subtle metallic cyan shimmer hover sweep */}
              <div
                className={`pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent to-transparent ${
                  isLight ? 'via-sky-500/15' : 'via-sky-400/10'
                }`}
              />

              <div className="flex items-start justify-between gap-3 mb-2.5">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`p-2.5 rounded-xl bg-gradient-to-br border ${
                      isLight
                        ? 'from-sky-500/15 to-indigo-500/15 border-sky-600/35 text-sky-700'
                        : 'from-sky-500/20 to-indigo-500/20 border-sky-400/40 text-sky-300'
                    }`}
                  >
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <span className={`font-mono text-[10px] block ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}`}>
                      {t(awd.code)}
                    </span>
                    <span className={`font-mono text-[11px] ${isLight ? 'text-indigo-700' : 'text-indigo-300'}`}>
                      {t(awd.domain)}
                    </span>
                  </div>
                </div>
                <span
                  className={`font-mono text-xs px-2.5 py-0.5 rounded border ${
                    isLight
                      ? 'bg-emerald-50 border-emerald-600/35 text-emerald-700 font-semibold'
                      : 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                  }`}
                >
                  {t(awd.year)}
                </span>
              </div>

              <h3
                className={`text-base sm:text-lg font-bold transition-colors mb-1 ${
                  isLight ? 'text-slate-900 group-hover:text-sky-700' : 'text-slate-100 group-hover:text-sky-300'
                }`}
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                {t(awd.title)}
              </h3>
              <p className={`text-xs font-mono mb-2 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{awd.issuer}</p>
              <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>{t(awd.summary)}</p>
            </CockpitPanel>
          ))}
        </div>
      </div>

      {/* Citation Verification HUD Modal */}
      {inspectedAward && (
        <CockpitDialog titleId="award-title" onClose={() => setInspectedAward(null)}>
          <div className="w-full">
            <CockpitPanel glow className="p-6">
              <div className={`flex items-start justify-between gap-3 border-b pb-3 mb-4 ${isLight ? 'border-sky-600/20' : 'border-sky-400/20'}`}>
                <div className="flex items-center gap-3">
                  <Award className={`w-7 h-7 shrink-0 ${isLight ? 'text-sky-600' : 'text-sky-400'}`} />
                  <div>
                    <span className={`font-mono text-[11px] font-semibold ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`}>
                      {t(inspectedAward.code)}
                    </span>
                    <h3 id="award-title"
                      className={`text-lg font-bold ${isLight ? 'text-slate-900' : 'text-slate-50'}`}
                      style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                    >
                      {t(inspectedAward.title)}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedAward(null)}
                  aria-label={t("Close award")}
                  className={`p-1 rounded-lg border cursor-pointer ${
                    isLight
                      ? 'border-slate-300 text-slate-600 hover:text-slate-900'
                      : 'border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className={`space-y-3 text-xs sm:text-sm ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                <div className={`flex justify-between font-mono text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  <span>{t("AUTHORITY:") + ' '}{inspectedAward.issuer}</span>
                  <span className={isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}>{t(inspectedAward.year)}</span>
                </div>
                <div
                  className={`rounded-lg border p-3.5 italic leading-relaxed ${
                    isLight
                      ? 'bg-sky-50/90 border-sky-600/25 text-slate-800'
                      : 'bg-[#071022] border-sky-400/20 text-slate-200'
                  }`}
                >
                  {t(inspectedAward.citation ?? inspectedAward.summary)}
                </div>
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setInspectedAward(null)}
                    className={`px-4 py-1.5 rounded-lg border font-mono text-xs cursor-pointer ${
                      isLight
                        ? 'bg-sky-600 border-sky-600 text-white hover:bg-sky-700'
                        : 'bg-sky-500/20 border-sky-400 text-sky-200 hover:bg-sky-500/30'
                    }`}
                  >
                    {t("ACKNOWLEDGE")}
                  </button>
                </div>
              </div>
            </CockpitPanel>
          </div>
        </CockpitDialog>
      )}
    </section>
  );
}

// ============================================================================
// 14. REGION 6: CONTACT ME ("ATC TOWER / OPEN CHANNEL") [0, 2]
// ============================================================================
function ContactRegion({ soundFX, isLight }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    scope: 'Process Automation',
    message: ''
  });
  const [draftRequested, setDraftRequested] = useState(false);

  const scopes = [
    'Idea & Feasibility',
    'Process Automation',
    'Software Development',
    'IT Infrastructure',
    'AI Integration & Training'
  ];

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PORTFOLIO_CONFIG.email);
    } catch {
      return;
    }
    soundFX.playConfirm();
    setCopied(true);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const name = formState.name.trim();
    const email = formState.email.trim();
    const message = formState.message.trim();
    if (!name || !email || !message) return;

    const subject = encodeURIComponent(`${t("Consulting inquiry")} — ${t(formState.scope)}`);
    const body = encodeURIComponent(`${t("Name")}: ${name}\n${t("Email")}: ${email}\n\n${message}`);
    window.location.href = `mailto:${PORTFOLIO_CONFIG.email}?subject=${subject}&body=${body}`;
    setDraftRequested(true);
    soundFX.playConfirm();
  };

  return (
    <section className="relative w-screen h-dvh overflow-y-auto overscroll-contain grid max-sm:[clip-path:inset(80px_0_52px)] sm:max-lg:[clip-path:inset(105px_0_0)] px-5 sm:px-16 lg:px-24 pt-24 sm:pt-28 lg:pt-20 pb-20">
      <div className="w-full max-w-6xl m-auto grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
        {/* Left Panel: ATC Status & Direct Frequencies */}
        <CockpitPanel data-no-drag="true" className="lg:col-span-5 p-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] mb-3 ${
                  isLight
                    ? 'bg-emerald-50 border-emerald-600/40 text-emerald-700 font-semibold'
                    : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                }`}
              >
                <span className={`h-2 w-2 rounded-full animate-ping ${isLight ? 'bg-emerald-600' : 'bg-emerald-400'}`} />
                <span>{t("PROJECT INQUIRIES")}</span>
              </div>
              <h2
                className={`text-xl sm:text-3xl font-bold ${isLight ? 'text-slate-900' : 'text-slate-50'}`}
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                {t("ATC Tower — Open Channel")}
              </h2>
              <p className={`text-xs sm:text-sm mt-1.5 leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                {t("Tell me what you want to build or what is getting in the way. We can start by evaluating what is feasible.")}
              </p>
            </div>

            {/* Direct Uplink Frequency (Copyable Email) */}
            <div
              className={`rounded-xl border p-3.5 ${
                isLight ? 'bg-sky-50/90 border-sky-600/25' : 'bg-[#071022]/90 border-sky-400/25'
              }`}
            >
              <span className={`font-mono text-[10px] block mb-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                {t("PRIMARY UPLINK FREQUENCY (DIRECT EMAIL)")}
              </span>
              <div className="flex items-center justify-between gap-2">
                <a
                  href={`mailto:${PORTFOLIO_CONFIG.email}`}
                  className={`font-mono text-xs sm:text-sm hover:underline truncate ${
                    isLight ? 'text-sky-700 font-semibold' : 'text-sky-300'
                  }`}
                >
                  {PORTFOLIO_CONFIG.email}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className={`shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-lg border font-mono text-[11px] cursor-pointer ${
                    isLight
                      ? 'bg-white border-sky-600/35 text-sky-700 hover:bg-sky-100/70'
                      : 'bg-sky-500/15 border-sky-400/35 text-sky-200 hover:bg-sky-500/25'
                  }`}
                >
                  {copied ? (
                    <Check className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{t(copied ? 'COPIED' : 'COPY')}</span>
                </button>
              </div>
            </div>

            {/* Base and time zone */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div
                className={`rounded-lg border p-3 ${
                  isLight ? 'bg-slate-50/95 border-slate-200' : 'bg-slate-900/70 border-slate-800'
                }`}
              >
                <div className={`flex items-center gap-1.5 font-mono text-[10px] mb-1 ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}`}>
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{t("OPERATIONAL BASE")}</span>
                </div>
                <span className={`font-mono text-[11px] ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                  {PORTFOLIO_CONFIG.base}
                </span>
              </div>
              <div
                className={`rounded-lg border p-3 ${
                  isLight ? 'bg-slate-50/95 border-slate-200' : 'bg-slate-900/70 border-slate-800'
                }`}
              >
                <div className={`flex items-center gap-1.5 font-mono text-[10px] mb-1 ${isLight ? 'text-emerald-600 font-semibold' : 'text-emerald-400'}`}>
                  <Clock className="w-3.5 h-3.5" />
                  <span>{t("TIME ZONE")}</span>
                </div>
                <span className={`font-mono text-[11px] ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                  {PORTFOLIO_CONFIG.timeZone}
                </span>
              </div>
            </div>
          </div>

          {/* External Channels */}
          <div className={`pt-4 border-t flex flex-wrap items-center gap-2 ${isLight ? 'border-sky-600/15' : 'border-sky-400/15'}`}>
            <a
              href={PORTFOLIO_CONFIG.socials.linkedin}
              target="_blank"
              rel="noreferrer"
              onMouseEnter={soundFX.playHover}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border font-mono text-xs transition-colors ${
                isLight
                  ? 'border-sky-600/30 bg-white text-slate-800 hover:border-sky-600 hover:text-sky-700'
                  : 'border-sky-400/25 bg-slate-900/80 text-slate-200 hover:border-sky-400 hover:text-sky-300'
              }`}
            >
              <span>LINKEDIN</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={PORTFOLIO_CONFIG.socials.github}
              target="_blank"
              rel="noreferrer"
              onMouseEnter={soundFX.playHover}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border font-mono text-xs transition-colors ${
                isLight
                  ? 'border-sky-600/30 bg-white text-slate-800 hover:border-sky-600 hover:text-sky-700'
                  : 'border-sky-400/25 bg-slate-900/80 text-slate-200 hover:border-sky-400 hover:text-sky-300'
              }`}
            >
              <span>GITHUB</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </CockpitPanel>

        {/* Right Panel: Glassmorphic Transmission Form */}
        <CockpitPanel data-no-drag="true" glow className="lg:col-span-7 p-5 flex flex-col justify-center">
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className={`flex items-center justify-between border-b pb-2 ${isLight ? 'border-sky-600/15' : 'border-sky-400/15'}`}>
              <span className={`font-mono text-xs ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}`}>
                {t("PROJECT BRIEF")}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="inquiry-name" className={`block font-mono text-[10px] mb-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  {t("CALLSIGN / YOUR NAME *")}
                </label>
                <input
                  type="text"
                  required
                  id="inquiry-name"
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  placeholder={t("Your name")}
                  className={`w-full rounded-lg border px-3 py-2 text-xs sm:text-sm focus:outline-none ${
                    isLight
                      ? 'bg-white border-sky-600/30 text-slate-900 placeholder-slate-400 focus:border-sky-600'
                      : 'bg-[#071022]/90 border-sky-400/25 text-slate-100 placeholder-slate-500 focus:border-sky-400'
                  }`}
                />
              </div>
              <div>
                <label htmlFor="inquiry-email" className={`block font-mono text-[10px] mb-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  {t("RETURN FREQUENCY / EMAIL *")}
                </label>
                <input
                  type="email"
                  required
                  id="inquiry-email"
                  value={formState.email}
                  onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                  placeholder="you@example.com"
                  className={`w-full rounded-lg border px-3 py-2 text-xs sm:text-sm focus:outline-none ${
                    isLight
                      ? 'bg-white border-sky-600/30 text-slate-900 placeholder-slate-400 focus:border-sky-600'
                      : 'bg-[#071022]/90 border-sky-400/25 text-slate-100 placeholder-slate-500 focus:border-sky-400'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className={`block font-mono text-[10px] mb-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                {t("PROJECT SCOPE / MISSION VECTOR")}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {scopes.map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => {
                      soundFX.playHover();
                      setFormState({ ...formState, scope: sc });
                    }}
                    className={`px-2.5 py-1 rounded-lg font-mono text-[11px] transition-all cursor-pointer border ${
                      formState.scope === sc
                        ? isLight
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : 'border-sky-400 bg-sky-500/20 text-sky-200'
                        : isLight
                        ? 'border-slate-300 bg-slate-50 text-slate-600 hover:text-slate-900'
                        : 'border-slate-700 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t(sc)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="inquiry-message" className={`block font-mono text-[10px] mb-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                {t("MISSION PARAMETERS / IDEA OR CHALLENGE")}
              </label>
              <textarea
                rows={3}
                required
                id="inquiry-message"
                  value={formState.message}
                onChange={(e) => setFormState({ ...formState, message: e.target.value })}
                placeholder={t("Describe your automation target, architecture bottleneck, feasibility question, or AI integration objective...")}
                className={`w-full rounded-lg border px-3 py-2 text-xs sm:text-sm focus:outline-none resize-none ${
                  isLight
                    ? 'bg-white border-sky-600/30 text-slate-900 placeholder-slate-400 focus:border-sky-600'
                    : 'bg-[#071022]/90 border-sky-400/25 text-slate-100 placeholder-slate-500 focus:border-sky-400'
                }`}
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className={`font-mono text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                {t("Opens a draft in your email app")}
              </span>
              <button
                type="submit"
                onMouseEnter={soundFX.playHover}
                className={`flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs sm:text-sm font-bold disabled:opacity-60 transition-all cursor-pointer ${
                  isLight
                    ? 'bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-[0_6px_20px_rgba(2,132,199,0.32)] hover:brightness-110'
                    : 'bg-gradient-to-r from-sky-400 to-indigo-500 text-slate-950 shadow-[0_0_24px_rgba(56,189,248,0.4)] hover:brightness-110'
                }`}
              >
                <Send className="w-4 h-4" />
                <span>
                  {t("Open email draft")}
                </span>
              </button>
            </div>
            {draftRequested && <p role="status" className="text-xs">{t("Send the draft from your email app to complete your inquiry.")}</p>}
          </form>
        </CockpitPanel>
      </div>
    </section>
  );
}

// ============================================================================
// 15. MAIN 2D SPATIAL WORLD-MAP PORTFOLIO APPLICATION
// ============================================================================
export default function Portfolio() {
  const [language, setLanguage] = useState(readLanguage);
  const t = translator(language);
  const nextLanguage = language === 'en' ? 'fr' : 'en';

  useEffect(() => applyLanguage(language), [language]);
  const [theme, setTheme] = useState(resolveInitialTheme);
  const [panel, setPanel] = useState(null);
  const [cockpitOpen, setCockpitOpen] = useState(showCockpitOnEntry);
  const [cockpitLaunching, setCockpitLaunching] = useState(false);
  const launchTimer = useRef(null);
  const cockpitButton = useRef(null);
  const [activeRegion, setActiveRegion] = useState(resolveInitialRegion);
  const [previousRegion, setPreviousRegion] = useState(null);
  const [isFlying, setIsFlying] = useState(false);
  const [headingDeg, setHeadingDeg] = useState(0);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const isLight = theme === 'light';

  // Continuous Curved Great-Circle Camera & Live GPS Interpolation State
  const initialReg = REGIONS[resolveInitialRegion()] || REGIONS.home;
  const [cameraState, setCameraState] = useState({
    col: initialReg.col,
    row: initialReg.row,
    scale: 1,
    bankDeg: 0,
    pitchDeg: 0,
    lat: initialReg.latDeg,
    lon: initialReg.lonDeg,
    progress: 1
  });

  const dragStartRef = useRef(null);
  const wheelLockRef = useRef(0);
  const animFrameRef = useRef(null);
  const reducedMotionRef = useRef(false);

  const soundFX = useSoundFX();
  const { playFlight } = soundFX;

  // Persist Day / Night theme preference in localStorage
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {}
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      soundFX.playThemeSwitch(next === 'light');
      return next;
    });
  }, [soundFX]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  useEffect(() => () => window.clearTimeout(launchTimer.current), []);

  function enterPortfolio(destination) {
    if (cockpitLaunching) return;
    try {
      window.sessionStorage.setItem(COCKPIT_ENTERED_KEY, 'true');
    } catch {}

    const finish = () => {
      setCockpitOpen(false);
      setCockpitLaunching(false);
      if (destination === 'contact') navigateTo(destination);
      requestAnimationFrame(() => cockpitButton.current?.focus());
    };
    if (reducedMotionRef.current) {
      finish();
      return;
    }

    setCockpitLaunching(true);
    playFlight();
    launchTimer.current = window.setTimeout(finish, COCKPIT_LAUNCH_MS);
  }

  // Animate Camera Along a Curved Great-Circle Quadratic Bezier Trajectory
  const runSphericalFlightAnimation = useCallback((fromId, toId) => {
    const from = REGIONS[fromId] || REGIONS.home;
    const to = REGIONS[toId] || REGIONS.home;

    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);

    if (reducedMotionRef.current) {
      setCameraState({
        col: to.col,
        row: to.row,
        scale: 1,
        bankDeg: 0,
        pitchDeg: 0,
        lat: to.latDeg,
        lon: to.lonDeg,
        progress: 1
      });
      setIsFlying(false);
      return;
    }

    const startCol = cameraState.col;
    const startRow = cameraState.row;
    const endCol = to.col;
    const endRow = to.row;
    const dCol = endCol - startCol;
    const dRow = endRow - startRow;

    // Great-Circle poleward arc control point:
    // East/West lateral flights curve noticeably poleward like a real spherical flight path!
    const midCol = (startCol + endCol) / 2;
    const midRow = (startRow + endRow) / 2;
    const isNorthern = midRow <= 0.25;
    const arcRowDeflection = Math.abs(dCol) > 0.2 ? (isNorthern ? -0.26 : 0.26) * Math.abs(dCol) : 0;
    const arcColDeflection = Math.abs(dCol) <= 0.2 && Math.abs(dRow) > 0.2 ? (dRow > 0 ? 0.12 : -0.12) : 0;

    const ctrlCol = midCol + arcColDeflection;
    const ctrlRow = midRow + arcRowDeflection;

    playFlight();
    setCameraState((current) => ({ ...current, progress: 0 }));
    const startTime = performance.now();

    const step = (now) => {
      const rawT = Math.min(1, (now - startTime) / FLIGHT_DURATION_MS);
      // Smooth cubic ease-in-out avionics autopilot curve
      const t = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
      const inv = 1 - t;

      // Quadratic Bezier camera coordinates
      const curCol = inv * inv * startCol + 2 * inv * t * ctrlCol + t * t * endCol;
      const curRow = inv * inv * startRow + 2 * inv * t * ctrlRow + t * t * endRow;

      // Instantaneous tangent along curved trajectory for live HUD heading & banking roll
      const tanCol = 2 * inv * (ctrlCol - startCol) + 2 * t * (endCol - ctrlCol);
      const tanRow = 2 * inv * (ctrlRow - startRow) + 2 * t * (endRow - ctrlRow);
      if (Math.hypot(tanCol, tanRow) > 0.001) {
        const liveHdg = Math.round((Math.atan2(tanCol, -tanRow) * 180) / Math.PI);
        setHeadingDeg(liveHdg);
      }

      // High-altitude climb/descent curve (zooms out to FL410 mid-flight: scale 1 -> 0.925 -> 1)
      const altitudeEnvelope = Math.sin(rawT * Math.PI);
      const scale = 1 - altitudeEnvelope * 0.072;

      // Subtle aerodynamic banking roll proportional to East/West turn vector
      const bankDeg = -dCol * altitudeEnvelope * 1.45;
      const pitchDeg = dRow * altitudeEnvelope * 1.1;

      // Live interpolated GPS Latitude / Longitude across the curved track
      const curLat = from.latDeg + (to.latDeg - from.latDeg) * t + (arcRowDeflection * -18 * altitudeEnvelope);
      const curLon = from.lonDeg + (to.lonDeg - from.lonDeg) * t;

      setCameraState({
        col: curCol,
        row: curRow,
        scale,
        bankDeg,
        pitchDeg,
        lat: curLat,
        lon: curLon,
        progress: t
      });

      if (rawT < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        setCameraState({
          col: endCol,
          row: endRow,
          scale: 1,
          bankDeg: 0,
          pitchDeg: 0,
          lat: to.latDeg,
          lon: to.lonDeg,
          progress: 1
        });
        setIsFlying(false);
      }
    };

    animFrameRef.current = requestAnimationFrame(step);
  }, [cameraState.col, cameraState.row, playFlight]);

  // Sync URL hash & localStorage whenever activeRegion changes
  useEffect(() => {
    const targetHash = REGIONS[activeRegion]?.hash || '#/home';
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, '', targetHash);
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, activeRegion);
    } catch {}
  }, [activeRegion]);

  // Listen to browser Back/Forward or manual hash edits
  useEffect(() => {
    const onHashChange = () => {
      const cleaned = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
      if (cleaned && REGIONS[cleaned] && cleaned !== activeRegion) {
        const prev = activeRegion;
        setPreviousRegion(prev);
        setActiveRegion(cleaned);
        setIsFlying(true);
        runSphericalFlightAnimation(prev, cleaned);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [activeRegion, runSphericalFlightAnimation]);

  // Core Flight Transition Controller
  const navigateTo = useCallback(
    (destId) => {
      if (!REGIONS[destId] || destId === activeRegion) return;

      const fromId = activeRegion;
      const from = REGIONS[fromId];
      const to = REGIONS[destId];
      const dx = to.col - from.col;
      const dy = to.row - from.row;
      const angle = Math.round((Math.atan2(dx, -dy) * 180) / Math.PI);
      setHeadingDeg(angle);

      setPreviousRegion(fromId);
      setActiveRegion(destId);
      setIsFlying(true);

      runSphericalFlightAnimation(fromId, destId);
    },
    [activeRegion, runSphericalFlightAnimation]
  );

  // Keyboard Arrow Navigation (when not focused inside form inputs)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (cockpitOpen || document.querySelector('dialog[open]')) return;
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      const cur = REGIONS[activeRegion];
      let target = null;
      if (e.key === 'ArrowUp') {
        target =
          getRegionAtGrid(cur.col, cur.row - 1) ||
          (activeRegion === 'services' || activeRegion === 'projects' ? REGIONS.awards : null);
      } else if (e.key === 'ArrowDown') {
        target =
          getRegionAtGrid(cur.col, cur.row + 1) ||
          (activeRegion === 'services' || activeRegion === 'projects' ? REGIONS.experience : null);
      } else if (e.key === 'ArrowLeft') {
        target =
          getRegionAtGrid(cur.col - 1, cur.row) ||
          (cur.col === 0 && cur.row !== 0 ? REGIONS.services : null);
      } else if (e.key === 'ArrowRight') {
        target =
          getRegionAtGrid(cur.col + 1, cur.row) ||
          (cur.col === 0 && cur.row !== 0 ? REGIONS.projects : null);
      }

      if (target) {
        e.preventDefault();
        navigateTo(target.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeRegion, cockpitOpen, navigateTo]);

  // Debounced Scroll-to-Travel across the logical flight sequence
  useEffect(() => {
    const onWheel = (e) => {
      // Do not hijack wheel if a modal overlay is open
      if (cockpitOpen || document.querySelector('dialog[open]')) return;
      const section = e.target.closest('main section');
      if (section && section.scrollHeight > section.clientHeight + 1) return;
      const now = Date.now();
      if (now - wheelLockRef.current < FLIGHT_DURATION_MS + 20) return;
      if (Math.abs(e.deltaY) < 28 && Math.abs(e.deltaX) < 28) return;

      wheelLockRef.current = now;
      const idx = SCROLL_SEQUENCE.indexOf(activeRegion);
      const forward = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY > 0 : e.deltaX > 0;
      const nextIdx = forward
        ? (idx + 1) % SCROLL_SEQUENCE.length
        : (idx - 1 + SCROLL_SEQUENCE.length) % SCROLL_SEQUENCE.length;

      navigateTo(SCROLL_SEQUENCE[nextIdx]);
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => window.removeEventListener('wheel', onWheel);
  }, [activeRegion, cockpitOpen, navigateTo]);

  // 2D Drag-to-Navigate / Touch-Swipe Airspace Handlers
  const handlePointerDown = (e) => {
    // Ignore clicks on interactive controls, buttons, inputs, cards, modals, or HUD
    if (
      e.target.closest(
        'button, a, input, textarea, select, [data-no-drag="true"]'
      )
    ) {
      return;
    }
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    // Damped resistance while panning airspace
    setDragOffset({ x: dx * 0.65, y: dy * 0.65 });
  };

  const handlePointerUp = () => {
    if (!isDragging || !dragStartRef.current) return;
    const { x, y } = dragOffset;
    setIsDragging(false);
    setDragOffset({ x: 0, y: 0 });
    dragStartRef.current = null;

    const threshold = 65;
    if (Math.hypot(x, y) < threshold) return;

    const cur = REGIONS[activeRegion];
    // Convert drag delta into target grid movement (dragging left moves camera right -> col + 1)
    const dCol = -x / (window.innerWidth * 0.35);
    const dRow = -y / (window.innerHeight * 0.35);

    // Primary axis or diagonal nearest snap
    let candidateId = null;
    if (Math.abs(x) > Math.abs(y) * 1.25) {
      const stepCol = x < 0 ? 1 : -1;
      const exact = getRegionAtGrid(cur.col + stepCol, cur.row);
      if (exact) {
        candidateId = exact.id;
      } else if (cur.col === 0) {
        candidateId = stepCol > 0 ? 'projects' : 'services';
      } else if ((cur.id === 'services' && stepCol > 0) || (cur.id === 'projects' && stepCol < 0)) {
        candidateId = 'home';
      }
    } else if (Math.abs(y) > Math.abs(x) * 1.25) {
      const stepRow = y < 0 ? 1 : -1;
      const exact = getRegionAtGrid(cur.col, cur.row + stepRow);
      if (exact) {
        candidateId = exact.id;
      } else if (cur.row === 0 && cur.col !== 0) {
        candidateId = stepRow > 0 ? 'experience' : 'awards';
      }
    } else {
      candidateId = getNearestRegion(cur.col + dCol, cur.row + dRow);
    }

    if (candidateId && candidateId !== activeRegion) {
      navigateTo(candidateId);
    }
  };

  const currentRegionObj = REGIONS[activeRegion];
  const onContactPage = activeRegion === 'contact';
  const PageActionIcon = onContactPage ? Compass : Radio;

  // Camera world translation: interpolated along curved great-circle path + live drag offset
  const cameraTranslateX = `calc(${-cameraState.col * 100}vw + ${dragOffset.x}px)`;
  const cameraTranslateY = `calc(${-cameraState.row * 100}dvh + ${dragOffset.y}px)`;
  const normalizedHeading = ((headingDeg % 360) + 360) % 360;
  const liveCoordsDisplay = isFlying
    ? formatLiveLatLon(cameraState.lat, cameraState.lon)
    : currentRegionObj.coords;

  return (
    <LanguageContext.Provider value={language}>
      <ThemeContext.Provider value={theme}>
          <div
            inert={cockpitOpen}
            aria-hidden={cockpitOpen}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`relative w-screen h-dvh overflow-hidden transition-colors duration-500 ${
              isLight ? 'bg-[#ECF4FC] text-[#0F172A]' : 'bg-[#050A14] text-[#F8FAFC]'
            } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
            style={{
              fontFamily: "'Inter', sans-serif",
              touchAction: 'pan-y',
              perspective: '1600px'
            }}
          >
            {/* Load Google Fonts & Custom Keyframes */}
            <style>{`
              @keyframes radarSpin {
                from { transform: rotate(0deg); }
                to { transform: rotate(360deg); }
              }

              @keyframes flightDash {
                to { stroke-dashoffset: -48; }
              }

              @media (prefers-reduced-motion: reduce) {
                *, *::before, *::after {
                  animation-duration: 0.01ms !important;
                  transition-duration: 0.01ms !important;
                }
              }
            `}</style>

            {/* Deep Stratosphere / Daylight Horizon Atmosphere (Parallax Layer 0) */}
            <div
              className="pointer-events-none fixed inset-0 z-0 transition-all duration-500"
              style={{
                background: isLight
                  ? 'radial-gradient(circle at 50% 18%, rgba(186, 230, 253, 0.55) 0%, rgba(224, 242, 254, 0.42) 42%, rgba(232, 241, 250, 0.98) 84%)'
                  : 'radial-gradient(circle at 50% 22%, rgba(56, 189, 248, 0.11) 0%, rgba(99, 102, 241, 0.06) 38%, rgba(5, 10, 20, 0.98) 80%)',
                transform: `translate3d(${-cameraState.col * 16 + dragOffset.x * 0.08}px, ${
                  -cameraState.row * 16 + dragOffset.y * 0.08
                }px, 0)`
              }}
            />
            <div
              className={`pointer-events-none fixed inset-0 z-0 transition-opacity duration-500 ${
                isLight ? 'opacity-25' : 'opacity-35'
              }`}
              style={{
                backgroundImage: isLight
                  ? 'radial-gradient(rgba(2, 132, 199, 0.30) 1px, transparent 1px), radial-gradient(rgba(79, 70, 229, 0.22) 1px, transparent 1px)'
                  : 'radial-gradient(rgba(224, 242, 254, 0.55) 1px, transparent 1px), radial-gradient(rgba(56, 189, 248, 0.4) 1px, transparent 1px)',
                backgroundSize: '110px 110px, 170px 170px',
                backgroundPosition: '0 0, 45px 60px',
                transform: `translate3d(${-cameraState.col * 24 + dragOffset.x * 0.12}px, ${
                  -cameraState.row * 24 + dragOffset.y * 0.12
                }px, 0)`
              }}
            />

            {/* ==================================================================== */}
            {/* FIXED TOP-LEFT COCKPIT HUD TELEMETRY BAR                             */}
            {/* ==================================================================== */}
            <header
              data-no-drag="true"
              className="pointer-events-none fixed top-3 left-3 sm:left-4 z-40 flex flex-col lg:flex-row items-start lg:items-center gap-1 lg:gap-2"
            >
              <div
                className={`pointer-events-auto flex items-center gap-1.5 sm:gap-2 rounded-xl border backdrop-blur-xl px-1.5 py-1 sm:px-3.5 sm:py-2 shadow-lg transition-colors duration-300 ${
                  isLight
                    ? 'border-sky-600/30 bg-white/90'
                    : 'border-sky-400/30 bg-[#071022]/85'
                }`}
              >
                <div
                  className={`hidden min-[360px]:flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg border ${
                    isLight
                      ? 'bg-sky-500/15 border-sky-600/35 text-sky-700'
                      : 'bg-sky-500/20 border-sky-400/40 text-sky-300'
                  }`}
                >
                  <Plane
                    className="w-4 h-4 transition-transform duration-150"
                    style={{ transform: `rotate(${normalizedHeading - 45}deg)` }}
                  />
                </div>
                <div className="leading-tight">
                  <div className={`flex items-center gap-2 font-mono text-xs font-bold ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
                    <span className="max-[359px]:text-[9px]">{PORTFOLIO_CONFIG.callsign}</span>
                    <span
                      className={`hidden lg:inline text-[10px] px-1.5 py-0.5 rounded border ${
                        isLight
                          ? 'bg-sky-500/10 text-sky-700 border-sky-600/25'
                          : 'bg-sky-500/15 text-sky-300 border border-sky-400/25'
                      }`}
                    >
                      {currentRegionObj.flightLevel}
                    </span>
                    <span className={`hidden xl:inline text-[10px] ${isLight ? 'text-emerald-600 font-semibold' : 'text-emerald-400'}`}>
                      {currentRegionObj.icao}
                    </span>
                  </div>
                  <div className={`font-mono text-[10px] hidden sm:block ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                    {liveCoordsDisplay} • HDG {String(normalizedHeading).padStart(3, '0')}° • MACH {isFlying ? '0.86' : currentRegionObj.mach}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigateTo(onContactPage ? 'services' : 'contact')}
                className={`pointer-events-auto max-[379px]:ml-10 flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold shadow-lg transition-colors ${
                  isLight
                    ? 'border-sky-700 bg-sky-700 text-white hover:bg-sky-800'
                    : 'border-sky-300/60 bg-[#102B46] text-sky-100 hover:bg-sky-800'
                }`}
              >
                <PageActionIcon aria-hidden="true" className="size-3.5 shrink-0" />
                {onContactPage ? t('Explore services') : t('Let’s talk about your project')}
              </button>

              {/* Flight Transition Telemetry Indicator */}
              <div
                className={`hidden 2xl:flex items-center gap-2 rounded-xl border backdrop-blur-md px-3 py-1.5 font-mono text-[10px] transition-colors ${
                  isLight
                    ? 'border-sky-600/25 bg-white/85'
                    : 'border-sky-400/20 bg-[#071022]/75'
                }`}
              >
                <Activity
                  className={`w-3.5 h-3.5 ${
                    isFlying
                      ? isLight
                        ? 'text-sky-600 animate-pulse'
                        : 'text-sky-400 animate-pulse'
                      : isLight
                      ? 'text-emerald-600'
                      : 'text-emerald-400'
                  }`}
                />
                <span className={isFlying ? (isLight ? 'text-sky-700 font-semibold' : 'text-sky-300') : isLight ? 'text-slate-700' : 'text-slate-300'}>
                  {isFlying
                    ? `${t("GREAT-CIRCLE ARC")} → ${t(currentRegionObj.shortLabel)} [BANK ${cameraState.bankDeg >= 0 ? '+' : ''}${cameraState.bankDeg.toFixed(1)}°]`
                    : `${t("SPHERICAL LOCK")} // ${t(currentRegionObj.title)}`}
                </span>
              </div>
            </header>

            {/* ==================================================================== */}
            {/* FIXED TOP-RIGHT DAY/NIGHT EFB SWITCH + AUDIO SFX + B787 MINI-MAP     */}
            {/* ==================================================================== */}
            <div
              data-no-drag="true"
              className="fixed top-3 right-3 sm:right-4 z-40 flex items-start gap-1.5 sm:gap-2"
            >
              {/* Boeing 787 Electrochromic Cabin Window DAY / NGT Theme Switch Toggle */}
              <button
                type="button"
                role="switch"
                aria-checked={isLight}
                aria-label={t("Toggle Daylight / Night Flight-Deck Theme")}
                onClick={handleToggleTheme}
                onMouseEnter={soundFX.playHover}
                className={`group flex items-center gap-2 rounded-xl border px-1.5 min-[360px]:px-2.5 py-1.5 font-mono text-[11px] backdrop-blur-xl transition-all cursor-pointer shadow-lg ${
                  isLight
                    ? 'border-sky-600/35 bg-white/90 text-slate-800 hover:border-sky-600'
                    : 'border-sky-400/30 bg-[#071022]/85 text-slate-200 hover:border-sky-400'
                }`}
                title={t("Switch Boeing 787 Electrochromic Day / Night EFB Mode")}
              >
                {/* Pill Switch Track */}
                <div
                  className={`relative flex h-5 w-9 items-center rounded-full p-0.5 transition-colors duration-300 ${
                    isLight
                      ? 'bg-sky-100 border border-sky-600/35'
                      : 'bg-slate-900 border border-sky-400/30'
                  }`}
                >
                  <span
                    className={`flex h-3.5 w-3.5 items-center justify-center rounded-full transition-transform duration-300 ${
                      isLight
                        ? 'translate-x-4 bg-amber-500 text-white shadow-[0_0_8px_rgba(245,158,11,0.65)]'
                        : 'translate-x-0 bg-sky-400 text-slate-950 shadow-[0_0_8px_rgba(56,189,248,0.65)]'
                    }`}
                  >
                    {isLight ? <Sun className="w-2.5 h-2.5" /> : <Moon className="w-2.5 h-2.5" />}
                  </span>
                </div>
                <span className={`hidden sm:inline font-semibold tracking-wider ${isLight ? 'text-sky-700' : 'text-sky-300'}`}>
                  {t(isLight ? 'DAY' : 'NGT')}
                </span>
              </button>

              <button
                type="button"
                className={`flex min-h-8 items-center gap-1 rounded-xl border px-2 font-mono text-[10px] shadow-lg backdrop-blur-xl ${isLight
                  ? 'border-sky-600/35 bg-white/90 text-sky-800 hover:border-sky-600'
                  : 'border-sky-400/30 bg-[#071022]/85 text-sky-200 hover:border-sky-400'}`}
                aria-label={nextLanguage === 'fr' ? 'Switch to French' : 'Passer en anglais'}
                onClick={() => setLanguage(nextLanguage)}
              >
                <span lang="en" className={language === 'en' ? 'font-bold' : 'opacity-65'}>EN</span>
                <span aria-hidden="true">/</span>
                <span lang="fr" className={language === 'fr' ? 'font-bold' : 'opacity-65'}>FR</span>
              </button>

              {/* Procedural Cockpit Audio Mute / Unmute Toggle */}
              <button
                type="button"
                onClick={soundFX.toggleSound}
                onMouseEnter={soundFX.playHover}
                className={`flex items-center gap-1.5 rounded-xl border px-2 sm:px-3 py-2 font-mono text-[11px] backdrop-blur-xl transition-all cursor-pointer shadow-lg ${
                  soundFX.soundEnabled
                    ? isLight
                      ? 'border-emerald-600/45 bg-emerald-50/90 text-emerald-700 font-semibold'
                      : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                    : isLight
                    ? 'border-sky-600/30 bg-white/90 text-slate-700 hover:border-sky-600'
                    : 'border-sky-400/30 bg-[#071022]/85 text-slate-300 hover:border-sky-400'
                }`}
                aria-pressed={soundFX.soundEnabled}
                aria-label={t("Toggle cockpit audio")}
                title={t("Toggle Procedural Cockpit Audio")}
              >
                {soundFX.soundEnabled ? (
                  <Volume2 className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />
                ) : (
                  <VolumeX className={`w-3.5 h-3.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`} />
                )}
                <span className="hidden sm:inline">
                  {t(soundFX.soundEnabled ? 'SFX: ON' : 'SFX: MUTED')}
                </span>
              </button>

              <button
                ref={cockpitButton}
                type="button"
                aria-label={t('Return to cockpit')}
                title={t('Return to cockpit')}
                onClick={() => setCockpitOpen(true)}
                className={`max-[379px]:fixed max-[379px]:left-3 max-[379px]:top-12 flex min-h-8 items-center gap-1 rounded-xl border px-2 font-mono text-[10px] shadow-lg backdrop-blur-xl ${isLight
                  ? 'border-sky-600/35 bg-white/90 text-sky-800 hover:border-sky-600'
                  : 'border-sky-400/30 bg-[#071022]/85 text-sky-200 hover:border-sky-400'}`}
              >
                <Compass className="size-3.5" />
                <span className="hidden lg:inline">{t('Cockpit')}</span>
              </button>

              <RadarMiniMap
                activeRegion={activeRegion}
                previousRegion={previousRegion}
                headingDeg={headingDeg}
                flightProgress={cameraState.progress}
                onNavigate={navigateTo}
                soundFX={soundFX}
                isLight={isLight}
              />
            </div>

            {/* ==================================================================== */}
            {/* PERIMETER DIRECTIONAL FLIGHT ARROWS                                  */}
            {/* ==================================================================== */}
            <PerimeterWaypoints
              activeRegion={activeRegion}
              onNavigate={navigateTo}
              soundFX={soundFX}
              isLight={isLight}
            />

            {/* ==================================================================== */}
            {/* DYNAMIC GREAT-CIRCLE FLIGHT HUD OVERLAY DURING TRANSITIONS           */}
            {/* ==================================================================== */}
            <div
              className={`pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-end pb-20 transition-opacity duration-300 ${
                isFlying ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <div
                className={`rounded-full border backdrop-blur-md px-4 py-1.5 font-mono text-[11px] flex items-center gap-2.5 ${
                  isLight
                    ? 'border-sky-600/45 bg-white/90 text-sky-800 shadow-[0_8px_28px_rgba(2,132,199,0.25)]'
                    : 'border-sky-400/45 bg-[#050A14]/80 text-sky-300 shadow-[0_0_30px_rgba(56,189,248,0.35)]'
                }`}
              >
                <Plane
                  className={`w-3.5 h-3.5 ${isLight ? 'text-sky-600' : 'text-sky-400'}`}
                  style={{ transform: `rotate(${normalizedHeading - 45}deg)` }}
                />
                <span>{t("GREAT-CIRCLE VECTOR TO") + ' '}{t(currentRegionObj.shortLabel)}</span>
                <span className={`hidden sm:inline ${isLight ? 'text-emerald-600 font-semibold' : 'text-emerald-400'}`}>
                  • {liveCoordsDisplay}
                </span>
              </div>
            </div>

            {/* ==================================================================== */}
            {/* GIANT 2D DRAGGABLE SPHERICAL WORLD-MAP AIRSPACE CANVAS               */}
            {/* ==================================================================== */}
            <main
              className="relative w-screen h-dvh will-change-transform"
              style={{
                transform: `translate3d(${cameraTranslateX}, ${cameraTranslateY}, 0) scale(${cameraState.scale.toFixed(
                  4
                )}) rotateZ(${cameraState.bankDeg.toFixed(2)}deg) rotateX(${cameraState.pitchDeg.toFixed(2)}deg)`,
                transformOrigin: `${currentRegionObj.col * 100 + 50}vw ${currentRegionObj.row * 100 + 50}dvh`
              }}
            >
              {/* Expansive Curved Cartographic World Map, Continents, Pole-Convergent Graticule & ICAO Beacons */}
              <WorldMapBackground
                cameraCol={cameraState.col}
                cameraRow={cameraState.row}
                activeRegion={activeRegion}
                previousRegion={previousRegion}
                flightProgress={cameraState.progress}
                isLight={isLight}
              />

              {/* 1. HOME (0, 0) */}
              <div
                inert={activeRegion !== 'home'}
                aria-hidden={activeRegion !== 'home'}
                className="absolute top-0 left-0 w-screen h-dvh"
                style={{ transform: 'translate3d(0vw, 0dvh, 0)' }}
              >
                <HomeRegion onNavigate={navigateTo} soundFX={soundFX} isLight={isLight} />
              </div>

              {/* 2. AWARDS (0, -1) [NORTH] */}
              <div
                inert={activeRegion !== 'awards'}
                aria-hidden={activeRegion !== 'awards'}
                className="absolute top-0 left-0 w-screen h-dvh"
                style={{ transform: 'translate3d(0vw, -100dvh, 0)' }}
              >
                <AwardsRegion soundFX={soundFX} isLight={isLight} />
              </div>

              {/* 3. SERVICES (-1, 0) [WEST] */}
              <div
                inert={activeRegion !== 'services'}
                aria-hidden={activeRegion !== 'services'}
                className="absolute top-0 left-0 w-screen h-dvh"
                style={{ transform: 'translate3d(-100vw, 0dvh, 0)' }}
              >
                <ServicesRegion onNavigate={navigateTo} soundFX={soundFX} isLight={isLight} />
              </div>

              {/* 4. PROJECTS (1, 0) [EAST] */}
              <div
                inert={activeRegion !== 'projects'}
                aria-hidden={activeRegion !== 'projects'}
                className="absolute top-0 left-0 w-screen h-dvh"
                style={{ transform: 'translate3d(100vw, 0dvh, 0)' }}
              >
                <ProjectsRegion soundFX={soundFX} isLight={isLight} openPanel={setPanel} />
              </div>

              {/* 5. SKILLS, EDU & EXPERIENCE (0, 1) [SOUTH] */}
              <div
                inert={activeRegion !== 'experience'}
                aria-hidden={activeRegion !== 'experience'}
                className="absolute top-0 left-0 w-screen h-dvh"
                style={{ transform: 'translate3d(0vw, 100dvh, 0)' }}
              >
                <ExperienceRegion soundFX={soundFX} isLight={isLight} />
              </div>

              {/* 6. CONTACT ME (0, 2) [FAR SOUTH / TERMINAL] */}
              <div
                inert={activeRegion !== 'contact'}
                aria-hidden={activeRegion !== 'contact'}
                className="absolute top-0 left-0 w-screen h-dvh"
                style={{ transform: 'translate3d(0vw, 200dvh, 0)' }}
              >
                <ContactRegion soundFX={soundFX} isLight={isLight} />
              </div>
            </main>

            {/* ==================================================================== */}
            {/* BOTTOM COCKPIT STATUS & SEQUENCE TELEMETRY BAR                       */}
            {/* ==================================================================== */}
            <footer
              data-no-drag="true"
              className={`fixed bottom-0 inset-x-0 z-30 flex items-center justify-between border-t backdrop-blur-md px-2 sm:px-4 py-1.5 font-mono text-[10px] transition-colors duration-300 ${
                isLight
                  ? 'border-sky-600/20 bg-white/85 text-slate-600'
                  : 'border-sky-400/15 bg-[#050A14]/85 text-slate-400'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`h-1.5 w-1.5 rounded-full ${isLight ? 'bg-sky-600' : 'bg-sky-400'}`} />
                <span className="hidden lg:inline">{t("DRAG AIRSPACE • SCROLL • ARROW KEYS")}</span>

              </div>

              {/* Quick Flight Sequence Waypoint Dots */}
              <div className="flex flex-wrap items-center justify-center gap-0.5 sm:gap-1.5">
                {SCROLL_SEQUENCE.map((id) => {
                  const active = id === activeRegion;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => navigateTo(id)}
                      onMouseEnter={soundFX.playHover}
                      aria-current={active ? "page" : undefined}
                      aria-label={t(REGIONS[id].shortLabel)}
                      className={`px-1.5 py-0.5 rounded transition-all cursor-pointer ${
                        active
                          ? isLight
                            ? 'bg-sky-600 text-white font-semibold shadow-sm'
                            : 'bg-sky-400/20 text-sky-300 border border-sky-400/40 font-semibold'
                          : isLight
                          ? 'text-slate-500 hover:text-slate-900'
                          : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {id === 'experience' ? (
                        <><span className="sm:hidden">EXP</span><span className="hidden sm:inline">{t("EXPERIENCE")}</span></>
                      ) : t(REGIONS[id].shortLabel)}
                    </button>
                  );
                })}
              </div>

              <div className="hidden xl:block text-slate-500">
                {t("GRID [")}{currentRegionObj.col}, {currentRegionObj.row}] // {currentRegionObj.hash}
              </div>
              <button type="button" className="cursor-pointer px-1.5 py-0.5 hover:underline" onClick={() => setPanel('articles')}>
                ARTICLES
              </button>
            </footer>
          </div>
          {cockpitOpen && (
            <CockpitEntrance
              isLight={isLight}
              isLaunching={cockpitLaunching}
              onEnter={() => enterPortfolio()}
              onContact={() => enterPortfolio('contact')}
              onToggleTheme={handleToggleTheme}
              onToggleLanguage={() => setLanguage(nextLanguage)}
              soundFX={soundFX}
              activeRegObj={currentRegionObj}
              map={COCKPIT_MAP}
            />
          )}
          {panel && (
            <CockpitDialog titleId="portfolio-panel-title" onClose={() => setPanel(null)}>
              <div className="rounded-xl border border-sky-500/40 bg-[var(--bg)] p-4 sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-4">
                  <h2 id="portfolio-panel-title" className="font-mono text-sm uppercase">{panel === 'daiky' ? 'Daiky' : 'Articles'}</h2>
                  <button type="button" onClick={() => setPanel(null)} className="cursor-pointer rounded border border-sky-500/40 p-1.5" aria-label={t("Close panel")}>
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <React.Suspense fallback={<p role="status">{t("Loading…")}</p>}>
                  {panel === 'daiky' ? <DailyAssistant embedded /> : <Articles embedded />}
                </React.Suspense>
              </div>
            </CockpitDialog>
          )}
      </ThemeContext.Provider>
    </LanguageContext.Provider>
  );
}
