import React, { useMemo, useState } from 'react';
import { Album, Song } from '../types';

interface ListenItem {
  song: Song;
  album: Album;
  playCount: number;
  likeCount: number;
}

interface StatsCurvesPanelProps {
  albumListenItems: ListenItem[];
  albums: Album[];
  songs: Song[];
  loading?: boolean;
}

interface ChartPoint {
  x: number;
  y: number;
}

function buildSmoothCurvePath(points: ChartPoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) {
    const midX = (points[0].x + points[1].x) / 2;
    return `M ${points[0].x} ${points[0].y} C ${midX} ${points[0].y}, ${midX} ${points[1].y}, ${points[1].x} ${points[1].y}`;
  }

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function buildAreaPath(points: ChartPoint[], baselineY: number): string {
  if (points.length === 0) return '';
  const curve = buildSmoothCurvePath(points);
  const last = points[points.length - 1];
  const first = points[0];
  return `${curve} L ${last.x.toFixed(1)} ${baselineY} L ${first.x.toFixed(1)} ${baselineY} Z`;
}

export const StatsCurvesPanel: React.FC<StatsCurvesPanelProps> = ({
  albumListenItems,
  albums,
  songs,
  loading = false,
}) => {
  const [hoveredTrackIdx, setHoveredTrackIdx] = useState<number | null>(null);
  const [hoveredAlbumIdx, setHoveredAlbumIdx] = useState<number | null>(null);

  const trackSeries = useMemo(() => {
    const source =
      albumListenItems.length > 0
        ? albumListenItems.slice(0, 10).map((item) => ({
            label: item.song.titre,
            sublabel: item.album.titreAlbum,
            plays: item.playCount,
            likes: item.likeCount,
          }))
        : songs.slice(0, 10).map((s) => ({
            label: s.titre,
            sublabel: s.artiste,
            plays: s.plays || 0,
            likes: s.likes || 0,
          }));

    if (source.length === 1) {
      return [
        { label: 'Début', sublabel: source[0].sublabel, plays: 0, likes: 0 },
        ...source,
      ];
    }
    return source;
  }, [albumListenItems, songs]);

  const albumSeries = useMemo(() => {
    const map = new Map<
      string,
      { label: string; artist: string; tracks: number; plays: number; likes: number }
    >();

    albums.forEach((alb) => {
      const id = alb.trackingId || alb.trackingIdAlbum || alb.titreAlbum;
      map.set(id, {
        label: alb.titreAlbum,
        artist: alb.nomArtiste || 'Artiste',
        tracks: alb.songs?.length || 0,
        plays: 0,
        likes: 0,
      });
    });

    albumListenItems.forEach(({ album, playCount, likeCount }) => {
      const id = album.trackingId || album.trackingIdAlbum || album.titreAlbum;
      const current = map.get(id);
      if (current) {
        current.plays += playCount;
        current.likes += likeCount;
      }
    });

    albums.forEach((alb) => {
      const id = alb.trackingId || alb.trackingIdAlbum || alb.titreAlbum;
      const entry = map.get(id);
      if (entry && entry.tracks === 0) {
        const count = songs.filter(
          (s) =>
            s.albumTrackingId &&
            (s.albumTrackingId === id ||
              s.albumTrackingId === alb.trackingId ||
              s.albumTrackingId === alb.trackingIdAlbum)
        ).length;
        entry.tracks = count;
      }
    });

    const list = Array.from(map.values()).slice(0, 8);
    if (list.length === 1) {
      return [
        { label: 'Base', artist: list[0].artist, tracks: 0, plays: 0, likes: 0 },
        ...list,
      ];
    }
    return list;
  }, [albums, albumListenItems, songs]);

  const W = 460;
  const H = 164;
  const padX = 28;
  const padTop = 16;
  const padBottom = 26;
  const plotW = W - padX * 2;
  const plotH = H - padTop - padBottom;
  const baselineY = padTop + plotH;

  const maxTrackVal = Math.max(
    1,
    ...trackSeries.map((d) => Math.max(d.plays, d.likes))
  );

  const trackPlayPoints: ChartPoint[] = trackSeries.map((d, i) => {
    const x =
      trackSeries.length > 1
        ? padX + (i / (trackSeries.length - 1)) * plotW
        : padX + plotW / 2;
    const y = baselineY - (d.plays / maxTrackVal) * plotH;
    return { x, y };
  });

  const trackLikePoints: ChartPoint[] = trackSeries.map((d, i) => {
    const x =
      trackSeries.length > 1
        ? padX + (i / (trackSeries.length - 1)) * plotW
        : padX + plotW / 2;
    const y = baselineY - (d.likes / maxTrackVal) * plotH;
    return { x, y };
  });

  const maxAlbumVal = Math.max(
    1,
    ...albumSeries.map((d) => Math.max(d.plays, d.tracks))
  );

  const albumPlayPoints: ChartPoint[] = albumSeries.map((d, i) => {
    const x =
      albumSeries.length > 1
        ? padX + (i / (albumSeries.length - 1)) * plotW
        : padX + plotW / 2;
    const y = baselineY - (d.plays / maxAlbumVal) * plotH;
    return { x, y };
  });

  const albumTrackPoints: ChartPoint[] = albumSeries.map((d, i) => {
    const x =
      albumSeries.length > 1
        ? padX + (i / (albumSeries.length - 1)) * plotW
        : padX + plotW / 2;
    const y = baselineY - (d.tracks / maxAlbumVal) * plotH;
    return { x, y };
  });

  const activeTrack =
    hoveredTrackIdx !== null
      ? trackSeries[hoveredTrackIdx]
      : trackSeries[trackSeries.length - 1] || null;

  const activeAlbum =
    hoveredAlbumIdx !== null
      ? albumSeries[hoveredAlbumIdx]
      : albumSeries[albumSeries.length - 1] || null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="bg-white dark:bg-[#111827] p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
          <div className="min-w-0">
            <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white tracking-tight">
              Écoutes et likes par morceau
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5 truncate">
              {activeTrack
                ? `${activeTrack.label} — ${activeTrack.plays} écoute${activeTrack.plays > 1 ? 's' : ''} · ${activeTrack.likes} like${activeTrack.likes > 1 ? 's' : ''}`
                : loading
                ? 'Chargement des statistiques...'
                : 'Aucune donnée enregistrée'}
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-300 shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#1B499B]" />
              <span>Écoutes</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#E11D48]" />
              <span>Likes</span>
            </span>
          </div>
        </div>

        {trackSeries.length === 0 ? (
          <div className="h-[164px] flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
            Ajoutez des morceaux pour afficher l&apos;évolution.
          </div>
        ) : (
          <div className="w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="w-full h-[164px] select-none overflow-visible"
              onMouseLeave={() => setHoveredTrackIdx(null)}
            >
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                const y = padTop + plotH * (1 - ratio);
                const val = Math.round(maxTrackVal * ratio);
                return (
                  <g key={idx}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={W - padX}
                      y2={y}
                      className="text-slate-200 dark:text-slate-800"
                      stroke="currentColor"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padX - 6}
                      y={y + 3}
                      textAnchor="end"
                      fontSize="9"
                      className="fill-slate-400 dark:fill-slate-500"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              <path
                d={buildAreaPath(trackPlayPoints, baselineY)}
                fill="#1B499B"
                fillOpacity={0.07}
              />
              <path
                d={buildAreaPath(trackLikePoints, baselineY)}
                fill="#E11D48"
                fillOpacity={0.05}
              />

              <path
                d={buildSmoothCurvePath(trackPlayPoints)}
                fill="none"
                stroke="#1B499B"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={buildSmoothCurvePath(trackLikePoints)}
                fill="none"
                stroke="#E11D48"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {hoveredTrackIdx !== null && trackPlayPoints[hoveredTrackIdx] && (
                <line
                  x1={trackPlayPoints[hoveredTrackIdx].x}
                  y1={padTop}
                  x2={trackPlayPoints[hoveredTrackIdx].x}
                  y2={baselineY}
                  stroke="#94A3B8"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
              )}

              {trackSeries.map((d, i) => {
                const pPlay = trackPlayPoints[i];
                const pLike = trackLikePoints[i];
                const isHovered = hoveredTrackIdx === i;
                const shortLabel =
                  d.label.length > 8 ? `${d.label.slice(0, 7)}…` : d.label;

                return (
                  <g
                    key={`${d.label}-${i}`}
                    onMouseEnter={() => setHoveredTrackIdx(i)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={pPlay.x - 18}
                      y={padTop - 4}
                      width={36}
                      height={plotH + 24}
                      fill="transparent"
                    />
                    <circle
                      cx={pPlay.x}
                      cy={pPlay.y}
                      r={isHovered ? 4.5 : 3}
                      className="fill-white dark:fill-[#111827]"
                      stroke="#1B499B"
                      strokeWidth="2"
                    />
                    <circle
                      cx={pLike.x}
                      cy={pLike.y}
                      r={isHovered ? 4 : 2.6}
                      className="fill-white dark:fill-[#111827]"
                      stroke="#E11D48"
                      strokeWidth="1.8"
                    />
                    <text
                      x={pPlay.x}
                      y={H - 6}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight={isHovered ? '600' : '500'}
                      className={
                        isHovered
                          ? 'fill-slate-900 dark:fill-white'
                          : 'fill-slate-500 dark:fill-slate-400'
                      }
                    >
                      {shortLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-[#111827] p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
          <div className="min-w-0">
            <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white tracking-tight">
              Activité par album
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5 truncate">
              {activeAlbum
                ? `${activeAlbum.label} — ${activeAlbum.plays} écoute${activeAlbum.plays > 1 ? 's' : ''} · ${activeAlbum.tracks} titre${activeAlbum.tracks > 1 ? 's' : ''}`
                : loading
                ? 'Calcul en cours...'
                : 'Aucun album enregistré'}
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-300 shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#EA580C]" />
              <span>Écoutes</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#0D9488]" />
              <span>Titres</span>
            </span>
          </div>
        </div>

        {albumSeries.length === 0 ? (
          <div className="h-[164px] flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
            Créez des albums pour suivre leurs écoutes.
          </div>
        ) : (
          <div className="w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="w-full h-[164px] select-none overflow-visible"
              onMouseLeave={() => setHoveredAlbumIdx(null)}
            >
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                const y = padTop + plotH * (1 - ratio);
                const val = Math.round(maxAlbumVal * ratio);
                return (
                  <g key={idx}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={W - padX}
                      y2={y}
                      className="text-slate-200 dark:text-slate-800"
                      stroke="currentColor"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padX - 6}
                      y={y + 3}
                      textAnchor="end"
                      fontSize="9"
                      className="fill-slate-400 dark:fill-slate-500"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              <path
                d={buildAreaPath(albumPlayPoints, baselineY)}
                fill="#EA580C"
                fillOpacity={0.08}
              />
              <path
                d={buildAreaPath(albumTrackPoints, baselineY)}
                fill="#0D9488"
                fillOpacity={0.06}
              />

              <path
                d={buildSmoothCurvePath(albumPlayPoints)}
                fill="none"
                stroke="#EA580C"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={buildSmoothCurvePath(albumTrackPoints)}
                fill="none"
                stroke="#0D9488"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {hoveredAlbumIdx !== null && albumPlayPoints[hoveredAlbumIdx] && (
                <line
                  x1={albumPlayPoints[hoveredAlbumIdx].x}
                  y1={padTop}
                  x2={albumPlayPoints[hoveredAlbumIdx].x}
                  y2={baselineY}
                  stroke="#94A3B8"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
              )}

              {albumSeries.map((d, i) => {
                const pPlay = albumPlayPoints[i];
                const pTrack = albumTrackPoints[i];
                const isHovered = hoveredAlbumIdx === i;
                const shortLabel =
                  d.label.length > 10 ? `${d.label.slice(0, 9)}…` : d.label;

                return (
                  <g
                    key={`${d.label}-${i}`}
                    onMouseEnter={() => setHoveredAlbumIdx(i)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={pPlay.x - 22}
                      y={padTop - 4}
                      width={44}
                      height={plotH + 24}
                      fill="transparent"
                    />
                    <circle
                      cx={pPlay.x}
                      cy={pPlay.y}
                      r={isHovered ? 4.5 : 3}
                      className="fill-white dark:fill-[#111827]"
                      stroke="#EA580C"
                      strokeWidth="2"
                    />
                    <circle
                      cx={pTrack.x}
                      cy={pTrack.y}
                      r={isHovered ? 4 : 2.6}
                      className="fill-white dark:fill-[#111827]"
                      stroke="#0D9488"
                      strokeWidth="1.8"
                    />
                    <text
                      x={pPlay.x}
                      y={H - 6}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight={isHovered ? '600' : '500'}
                      className={
                        isHovered
                          ? 'fill-slate-900 dark:fill-white'
                          : 'fill-slate-500 dark:fill-slate-400'
                      }
                    >
                      {shortLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>
    </div>
  );
};

export default StatsCurvesPanel;
