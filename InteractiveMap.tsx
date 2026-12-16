import React, { useState, useEffect, useMemo } from 'react';
import { MAP_QUIZZES } from '../data/mapData';
import { CheckCircle, XCircle, RotateCcw, Compass, ZoomIn, ZoomOut } from 'lucide-react';
import {
  geoMercator,
  geoNaturalEarth1,
  geoPath,
  geoGraticule10,
  GeoProjection
} from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import world110m from 'world-atlas/countries-110m.json';
import world50m from 'world-atlas/countries-50m.json';

interface InteractiveMapProps {
  selectedGradeId: string;
}

const VIEW_W = 800;
const VIEW_H = 600;

// ISO 3166-1 numeric codes for the 22 Arab League member states
const ARAB_COUNTRY_IDS = new Set([
  '818', // مصر
  '729', // السودان
  '434', // ليبيا
  '788', // تونس
  '012', // الجزائر
  '504', // المغرب
  '732', // الصحراء المغربية
  '478', // موريتانيا
  '262', // جيبوتي
  '706', // الصومال
  '174', // جزر القمر
  '682', // السعودية
  '887', // اليمن
  '512', // عُمان
  '784', // الإمارات
  '634', // قطر
  '048', // البحرين
  '414', // الكويت
  '368', // العراق
  '760', // سوريا
  '422', // لبنان
  '400', // الأردن
  '275'  // فلسطين
]);

// Accurate geographic river & canal geometries [lon, lat]
const NILE_RIVER_FEATURE: Feature<Geometry> = {
  type: 'Feature',
  properties: { name: 'Nile' },
  geometry: {
    type: 'MultiLineString',
    coordinates: [
      // White Nile -> Sudan -> Lake Nasser -> Cairo -> Delta Split
      [
        [32.55, 15.6],
        [33.95, 17.7],
        [31.8, 18.0],
        [30.5, 19.6],
        [31.25, 21.8],
        [31.9, 22.5],
        [32.88, 24.08],
        [32.64, 25.69],
        [32.72, 26.16],
        [31.7, 26.55],
        [31.18, 27.18],
        [30.76, 28.1],
        [31.1, 29.07],
        [31.23, 30.05],
        [31.13, 30.18]
      ],
      // Damietta Branch (فرع دمياط)
      [
        [31.13, 30.18],
        [31.26, 30.78],
        [31.55, 31.1],
        [31.82, 31.48]
      ],
      // Rosetta Branch (فرع رشيد)
      [
        [31.13, 30.18],
        [30.82, 30.72],
        [30.55, 31.18],
        [30.36, 31.46]
      ]
    ]
  }
};

const SUEZ_CANAL_FEATURE: Feature<Geometry> = {
  type: 'Feature',
  properties: { name: 'Suez Canal' },
  geometry: {
    type: 'LineString',
    coordinates: [
      [32.56, 29.95],
      [32.36, 30.58],
      [32.31, 31.26]
    ]
  }
};

const TIGRIS_EUPHRATES_FEATURE: Feature<Geometry> = {
  type: 'Feature',
  properties: { name: 'Tigris and Euphrates' },
  geometry: {
    type: 'MultiLineString',
    coordinates: [
      // Euphrates
      [
        [38.0, 36.8],
        [40.1, 35.3],
        [43.8, 33.4],
        [45.3, 31.3],
        [47.4, 31.0],
        [48.5, 29.95]
      ],
      // Tigris
      [
        [42.4, 37.1],
        [43.1, 36.3],
        [44.4, 33.3],
        [46.3, 32.1],
        [47.4, 31.0]
      ]
    ]
  }
};

const getDefaultMapForGrade = (gradeId: string): string => {
  if (gradeId === 'grade-4' || gradeId === 'grade-5' || gradeId === 'sec-1') {
    return 'egypt-map';
  }
  if (gradeId === 'prep-2' || gradeId === 'prep-3' || gradeId === 'sec-3') {
    return 'world-map';
  }
  return 'arab-world-map';
};

export const InteractiveMap: React.FC<InteractiveMapProps> = ({ selectedGradeId }) => {
  const [activeMapId, setActiveMapId] = useState<string>(() =>
    getDefaultMapForGrade(selectedGradeId)
  );
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  useEffect(() => {
    const recommended = getDefaultMapForGrade(selectedGradeId);
    setActiveMapId(recommended);
    const mapObj = MAP_QUIZZES.find((m) => m.id === recommended) || MAP_QUIZZES[0];
    setRevealedPoints({});
    setUserGuesses({});
    setActivePointId(mapObj.points[0]?.id || '');
    setZoomLevel(1);
  }, [selectedGradeId]);

  const currentMap = MAP_QUIZZES.find((m) => m.id === activeMapId) || MAP_QUIZZES[0];

  const [activePointId, setActivePointId] = useState<string>(currentMap.points[0]?.id || '');
  const [revealedPoints, setRevealedPoints] = useState<Record<string, boolean>>({});
  const [userGuesses, setUserGuesses] = useState<Record<string, string>>({});

  const activePoint =
    currentMap.points.find((p) => p.id === activePointId) || currentMap.points[0];

  // Parse GeoJSON countries once from bundled Natural Earth TopoJSON
  const geoData = useMemo(() => {
    const topo110 = world110m as unknown as Topology<{
      countries: GeometryCollection<{ name?: string }>;
    }>;
    const topo50 = world50m as unknown as Topology<{
      countries: GeometryCollection<{ name?: string }>;
    }>;

    const worldCountries = feature(
      topo110,
      topo110.objects.countries
    ) as unknown as FeatureCollection<Geometry, { name?: string }>;

    const detailedCountries = feature(
      topo50,
      topo50.objects.countries
    ) as unknown as FeatureCollection<Geometry, { name?: string }>;

    return { worldCountries, detailedCountries };
  }, []);

  // Build exact d3-geo projection + SVG paths for the active map type
  const mapRender = useMemo(() => {
    let projection: GeoProjection;
    let features: Feature<Geometry, { name?: string }>[];

    if (currentMap.mapType === 'world') {
      projection = geoNaturalEarth1().fitExtent(
        [
          [12, 16],
          [VIEW_W - 12, VIEW_H - 16]
        ],
        { type: 'Sphere' }
      );
      features = geoData.worldCountries.features;
    } else if (currentMap.mapType === 'arab_world') {
      projection = geoMercator().fitExtent(
        [
          [24, 24],
          [VIEW_W - 24, VIEW_H - 24]
        ],
        {
          type: 'MultiPoint',
          coordinates: [
            [-18, -2],
            [60.5, 37.8]
          ]
        }
      );
      features = geoData.detailedCountries.features;
    } else {
      projection = geoMercator().fitExtent(
        [
          [28, 28],
          [VIEW_W - 28, VIEW_H - 28]
        ],
        {
          type: 'MultiPoint',
          coordinates: [
            [24.2, 21.5],
            [37.4, 32.3]
          ]
        }
      );
      features = geoData.detailedCountries.features;
    }

    const pathGen = geoPath(projection);
    const spherePath = currentMap.mapType === 'world' ? pathGen({ type: 'Sphere' }) || '' : '';
    const graticulePath =
      currentMap.mapType === 'world' ? pathGen(geoGraticule10()) || '' : '';
    const equatorPath =
      currentMap.mapType === 'world'
        ? pathGen({
            type: 'LineString',
            coordinates: [
              [-180, 0],
              [180, 0]
            ]
          }) || ''
        : '';

    const nilePath =
      currentMap.mapType !== 'world' ? pathGen(NILE_RIVER_FEATURE) || '' : '';
    const suezPath =
      currentMap.mapType === 'egypt' ? pathGen(SUEZ_CANAL_FEATURE) || '' : '';
    const iraqRiversPath =
      currentMap.mapType === 'arab_world' ? pathGen(TIGRIS_EUPHRATES_FEATURE) || '' : '';

    const countryShapes = features
      .map((f, idx) => {
        const d = pathGen(f);
        if (!d) return null;
        const idStr = f.id !== undefined ? String(f.id) : '';
        const nameStr = f.properties?.name || '';
        const isHighlighted =
          currentMap.mapType === 'egypt'
            ? idStr === '818'
            : currentMap.mapType === 'arab_world'
            ? ARAB_COUNTRY_IDS.has(idStr) || nameStr === 'Somaliland'
            : true;

        return {
          key: `${idStr || nameStr || 'country'}-${idx}`,
          d,
          isHighlighted
        };
      })
      .filter(Boolean) as { key: string; d: string; isHighlighted: boolean }[];

    return {
      projection,
      spherePath,
      graticulePath,
      equatorPath,
      nilePath,
      suezPath,
      iraqRiversPath,
      countryShapes
    };
  }, [currentMap.mapType, geoData]);

  // Compute dynamic viewBox for crisp vector zoom centered around the selected point
  const activeViewBox = useMemo(() => {
    if (zoomLevel <= 1) {
      return { vx: 0, vy: 0, vw: VIEW_W, vh: VIEW_H };
    }

    const vw = VIEW_W / zoomLevel;
    const vh = VIEW_H / zoomLevel;

    let focusX = VIEW_W / 2;
    let focusY = VIEW_H / 2;
    if (activePoint?.coordinates) {
      const projected = mapRender.projection(activePoint.coordinates);
      if (projected) {
        focusX = projected[0];
        focusY = projected[1];
      }
    }

    const vx = Math.max(0, Math.min(VIEW_W - vw, focusX - vw / 2));
    const vy = Math.max(0, Math.min(VIEW_H - vh, focusY - vh / 2));
    return { vx, vy, vw, vh };
  }, [zoomLevel, activePoint, mapRender.projection]);

  // Project every pin using exact lon/lat -> viewBox percentages
  const projectedPins = useMemo(() => {
    return currentMap.points.map((point) => {
      let px = (point.xPercent / 100) * VIEW_W;
      let py = (point.yPercent / 100) * VIEW_H;

      if (point.coordinates) {
        const projected = mapRender.projection(point.coordinates);
        if (projected) {
          px = projected[0];
          py = projected[1];
        }
      }

      const xPct = ((px - activeViewBox.vx) / activeViewBox.vw) * 100;
      const yPct = ((py - activeViewBox.vy) / activeViewBox.vh) * 100;
      const isVisibleInView = xPct >= -2 && xPct <= 102 && yPct >= -2 && yPct <= 102;

      return { point, xPct, yPct, isVisibleInView };
    });
  }, [currentMap.points, mapRender.projection, activeViewBox]);

  // Options pool for guessing
  const allLabels = currentMap.points.map((p) => p.label);

  const handleSelectAnswer = (pointId: string, label: string) => {
    setUserGuesses((prev) => ({ ...prev, [pointId]: label }));
    setRevealedPoints((prev) => ({ ...prev, [pointId]: true }));
  };

  const handleResetMap = () => {
    setRevealedPoints({});
    setUserGuesses({});
    setActivePointId(currentMap.points[0]?.id || '');
    setZoomLevel(1);
  };

  const totalPoints = currentMap.points.length;
  const correctCount = currentMap.points.filter(
    (p) => userGuesses[p.id] === p.label
  ).length;

  const getMapTabLabel = (mapType: 'arab_world' | 'egypt' | 'world') => {
    if (mapType === 'arab_world') return 'خريطة الوطن العربي';
    if (mapType === 'egypt') return 'خريطة مصر';
    return 'خريطة العالم';
  };

  return (
    <div className="space-y-6">
      {/* Map Switcher Header */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-amber-600 dark:text-amber-400 block mb-0.5">
            السؤال الأول في كل امتحان دراسات اجتماعية في مصر
          </span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {currentMap.title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {currentMap.description}
          </p>
        </div>

        {/* Map Type Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          {MAP_QUIZZES.map((mapItem) => (
            <button
              key={mapItem.id}
              onClick={() => {
                setActiveMapId(mapItem.id);
                setRevealedPoints({});
                setUserGuesses({});
                setActivePointId(mapItem.points[0]?.id || '');
                setZoomLevel(1);
              }}
              className={`min-h-[44px] px-3.5 py-2 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                activeMapId === mapItem.id
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              {getMapTabLabel(mapItem.mapType)}
            </button>
          ))}

          <button
            onClick={handleResetMap}
            title="إعادة ضبط الخريطة"
            aria-label="إعادة ضبط الخريطة"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Map Interactive Arena */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Visual Map Canvas (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-3 sm:p-4 relative overflow-hidden">
          <div
            className="relative rounded-xl overflow-hidden aspect-[4/3] bg-sky-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            dir="ltr"
          >
            {/* Real Natural Earth Vector Blank Map */}
            <svg
              viewBox={`${activeViewBox.vx} ${activeViewBox.vy} ${activeViewBox.vw} ${activeViewBox.vh}`}
              className="w-full h-full select-none block"
              aria-label={currentMap.title}
            >
              <defs>
                <linearGradient id="tpssOceanGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#dbeafe" />
                  <stop offset="100%" stopColor="#bfdbfe" />
                </linearGradient>
                <linearGradient id="tpssOceanDarkGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0f172a" />
                  <stop offset="100%" stopColor="#1e293b" />
                </linearGradient>
              </defs>

              {/* Ocean Canvas */}
              {currentMap.mapType === 'world' ? (
                <>
                  <rect width={VIEW_W} height={VIEW_H} className="fill-slate-100 dark:fill-slate-950" />
                  <path
                    d={mapRender.spherePath}
                    className="fill-sky-100 dark:fill-slate-900 stroke-sky-300 dark:stroke-slate-700"
                    strokeWidth={1.2 / zoomLevel}
                  />
                  <path
                    d={mapRender.graticulePath}
                    fill="none"
                    className="stroke-sky-300/60 dark:stroke-slate-700/60"
                    strokeWidth={0.6 / zoomLevel}
                  />
                  <path
                    d={mapRender.equatorPath}
                    fill="none"
                    className="stroke-amber-500/45 dark:stroke-amber-400/35"
                    strokeWidth={0.9 / zoomLevel}
                    strokeDasharray={`${4 / zoomLevel},${3 / zoomLevel}`}
                  />
                </>
              ) : (
                <rect
                  width={VIEW_W}
                  height={VIEW_H}
                  className="fill-sky-100 dark:fill-slate-900"
                />
              )}

              {/* Countries Layer */}
              <g>
                {mapRender.countryShapes.map((shape) => (
                  <path
                    key={shape.key}
                    d={shape.d}
                    className={
                      shape.isHighlighted
                        ? 'fill-amber-200/95 dark:fill-amber-700/75 stroke-amber-700/80 dark:stroke-amber-300/70'
                        : 'fill-slate-200/85 dark:fill-slate-700/85 stroke-slate-300 dark:stroke-slate-600'
                    }
                    strokeWidth={
                      (shape.isHighlighted ? 0.9 : 0.6) / Math.sqrt(zoomLevel)
                    }
                    strokeLinejoin="round"
                  />
                ))}
              </g>

              {/* Real Nile River + Delta + Tigris/Euphrates + Suez Canal */}
              {mapRender.nilePath && (
                <path
                  d={mapRender.nilePath}
                  fill="none"
                  className="stroke-sky-500 dark:stroke-sky-400"
                  strokeWidth={(currentMap.mapType === 'egypt' ? 3.2 : 2.1) / zoomLevel}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {mapRender.suezPath && (
                <path
                  d={mapRender.suezPath}
                  fill="none"
                  className="stroke-cyan-600 dark:stroke-cyan-300"
                  strokeWidth={2.4 / zoomLevel}
                  strokeLinecap="round"
                />
              )}
              {mapRender.iraqRiversPath && (
                <path
                  d={mapRender.iraqRiversPath}
                  fill="none"
                  className="stroke-sky-500/90 dark:stroke-sky-400/80"
                  strokeWidth={1.6 / zoomLevel}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </svg>

            {/* Interactive Numbered Pins (projected from real lat/lon) */}
            {projectedPins.map(({ point, xPct, yPct, isVisibleInView }) => {
              if (!isVisibleInView) return null;
              const isSelected = point.id === activePoint.id;
              const isRevealed = revealedPoints[point.id];
              const isCorrect = userGuesses[point.id] === point.label;

              return (
                <button
                  key={point.id}
                  onClick={() => setActivePointId(point.id)}
                  style={{
                    left: `${xPct}%`,
                    top: `${yPct}%`,
                    transform: 'translate(-50%, -50%)'
                  }}
                  aria-label={`النقطة رقم ${point.number}`}
                  className={`absolute group z-10 ${
                    currentMap.mapType === 'world' && zoomLevel === 1
                      ? 'w-7 h-7 sm:w-7 sm:h-7 text-[11px]'
                      : 'w-8 h-8 text-xs'
                  } rounded-full flex items-center justify-center font-bold transition-transform shadow-md cursor-pointer ${
                    isSelected
                      ? 'scale-125 ring-4 ring-white dark:ring-slate-900 bg-amber-600 text-white z-20'
                      : isRevealed
                      ? isCorrect
                        ? 'bg-emerald-600 text-white'
                        : 'bg-rose-600 text-white'
                      : 'bg-slate-900 text-white hover:bg-amber-600'
                  }`}
                >
                  <span className="tabular-nums">{point.number}</span>

                  {/* Tooltip on Desktop Hover */}
                  <span className="hidden sm:block absolute bottom-full mb-1.5 px-2.5 py-1 bg-slate-900 text-white text-[11px] rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-lg" dir="rtl">
                    {isRevealed ? point.label : `رقم (${point.number}) - اضغط للحل`}
                  </span>
                </button>
              );
            })}

            {/* Compass Rose Decoration */}
            <div
              className="absolute top-2.5 right-2.5 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center gap-1 text-[11px] text-slate-700 dark:text-slate-200 font-bold shadow-xs"
              dir="rtl"
            >
              <Compass className="w-3.5 h-3.5 text-amber-600" />
              <span>الشمال ↑</span>
            </div>

            {/* Vector Zoom Controls */}
            <div
              className="absolute bottom-2.5 left-2.5 flex items-center gap-1 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs"
              dir="rtl"
            >
              <button
                onClick={() => setZoomLevel((z) => (z === 1 ? 1.8 : 2.6))}
                disabled={zoomLevel >= 2.6}
                aria-label="تكبير الخريطة"
                title="تكبير حول النقطة المحددة"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-amber-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={() => setZoomLevel((z) => (z >= 2.5 ? 1.8 : 1))}
                disabled={zoomLevel <= 1}
                aria-label="تصغير الخريطة"
                title="تصغير الخريطة"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-amber-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              {zoomLevel > 1 && (
                <button
                  onClick={() => setZoomLevel(1)}
                  className="px-2 h-8 rounded-lg text-[11px] font-bold text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  عرض كامل
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mt-3 px-1">
            <span>اضغط على أي رقم على الخريطة أو كبّر لرؤية المضايق بدقة</span>
            <span className="font-semibold text-amber-600 tabular-nums">
              تم إنجاز: {correctCount} من {totalPoints}
            </span>
          </div>
        </div>

        {/* Question & Practice Panel (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-6 space-y-5">
          <div className="border-b border-slate-200 dark:border-slate-700 pb-3">
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
              تحديد الظاهرة الجغرافية
            </span>
            <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
              ماذا يمثل الرقم ({activePoint.number}) على الخريطة؟
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              التصنيف: {activePoint.category}
            </p>
          </div>

          {/* Hint */}
          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200/60 dark:border-amber-800/40 text-xs text-amber-900 dark:text-amber-200">
            <strong>مفتاح الحل: </strong>
            {activePoint.hint}
          </div>

          {/* Options to Choose */}
          <div className="space-y-2 max-h-[340px] overflow-y-auto no-scrollbar pr-0.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              اختر الإجابة الصحيحة:
            </label>
            {allLabels.map((lbl, idx) => {
              const isSelectedOption = userGuesses[activePoint.id] === lbl;
              const isRevealed = revealedPoints[activePoint.id];
              const isCorrectAnswer = lbl === activePoint.label;

              let btnStyle =
                'border-slate-200 dark:border-slate-700 hover:border-amber-400 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200';

              if (isRevealed) {
                if (isCorrectAnswer) {
                  btnStyle =
                    'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-bold';
                } else if (isSelectedOption && !isCorrectAnswer) {
                  btnStyle =
                    'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200';
                }
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleSelectAnswer(activePoint.id, lbl)}
                  disabled={isRevealed}
                  className={`w-full min-h-[46px] text-right p-3 rounded-xl border transition-all text-xs sm:text-sm flex items-center justify-between cursor-pointer ${btnStyle}`}
                >
                  <span>{lbl}</span>
                  {isRevealed && isCorrectAnswer && (
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                  )}
                  {isRevealed && isSelectedOption && !isCorrectAnswer && (
                    <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Point Navigation Buttons */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-500 tabular-nums">
              النقطة {activePoint.number} من {totalPoints}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {currentMap.points.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setActivePointId(p.id)}
                  className={`min-w-[36px] min-h-[36px] rounded-lg text-xs font-bold transition-all cursor-pointer tabular-nums ${
                    p.id === activePoint.id
                      ? 'bg-amber-600 text-white'
                      : revealedPoints[p.id]
                      ? userGuesses[p.id] === p.label
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {p.number}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
