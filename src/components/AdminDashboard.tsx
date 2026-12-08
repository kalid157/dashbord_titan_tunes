import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { AdminRoute, DashboardStats, BackendConfig, Song, Album, Artist, SongListenRecord } from '../types';
import {
  Music,
  Disc,
  ListPlus,
  BellRing,
  ChevronRight,
  Layers,
  Terminal,
  Globe,
  ExternalLink,
  SlidersHorizontal,
  UserCheck,
  Users,
  KeyRound,
  Tag,
  Heart,
  Play,
  Headphones,
  CheckCircle,
  RefreshCw,
  ChevronLeft,
  Search,
  Newspaper,
  Mic2,
  Plus,
  Shield,
} from 'lucide-react';
import { api } from '../services/api';
import { StatsCurvesPanel } from './StatsCurvesPanel';

interface AdminDashboardProps {
  onNavigate: (route: AdminRoute) => void;
  stats: DashboardStats;
  backendConfig?: BackendConfig;
  onOpenSwaggerSettings?: () => void;
  songs?: Song[];
  albums?: Album[];
  artists?: Artist[];
  onPlaySong?: (song: Song) => void;
  showEndpoints?: boolean;
  pendingApprovalsCount?: number;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onNavigate,
  stats,
  backendConfig,
  onOpenSwaggerSettings,
  songs = [],
  albums = [],
  artists = [],
  onPlaySong,
  showEndpoints = false,
  pendingApprovalsCount = 0,
}) => {
  const registeredAlbumSongs = useMemo(() => {
    if (!albums || albums.length === 0) return [];
    const albumById = new Map<string, Album>();
    albums.forEach((alb) => {
      const id = alb.trackingId || alb.trackingIdAlbum || '';
      if (id) albumById.set(id, alb);
    });

    const seen = new Set<string>();
    const list: Array<Song & { albumTitle: string; albumCover: string }> = [];

    albums.forEach((alb) => {
      const albId = alb.trackingId || alb.trackingIdAlbum || '';
      const albSongs =
        alb.songs && alb.songs.length > 0
          ? alb.songs
          : songs.filter(
              (s) =>
                s.albumTrackingId &&
                (s.albumTrackingId === albId ||
                  s.albumTrackingId === alb.trackingId ||
                  s.albumTrackingId === alb.trackingIdAlbum)
            );
      albSongs.forEach((s) => {
        const sid = s.trackingIdSong || s.trackingId || '';
        if (sid && !seen.has(sid)) {
          seen.add(sid);
          list.push({
            ...s,
            trackingIdSong: sid,
            trackingId: sid,
            albumTitle: alb.titreAlbum || 'Album',
            albumCover: s.imageAlbum || alb.imageAlbum || '',
          });
        }
      });
    });

    songs.forEach((s) => {
      const sid = s.trackingIdSong || s.trackingId || '';
      if (!sid || seen.has(sid) || !s.albumTrackingId) return;
      const alb = albumById.get(s.albumTrackingId);
      if (alb) {
        seen.add(sid);
        list.push({
          ...s,
          trackingIdSong: sid,
          trackingId: sid,
          albumTitle: alb.titreAlbum || 'Album',
          albumCover: s.imageAlbum || alb.imageAlbum || '',
        });
      }
    });

    return list;
  }, [albums, songs]);

  const validListenUsers = useMemo(() => {
    const real = artists.filter(
      (a) => a.trackingId && a.trackingId !== '3fa85f64-5717-4562-b3fc-2c963f66afa6'
    );
    return real.length > 0 ? real : artists;
  }, [artists]);

  const [mostLiked, setMostLiked] = useState<{ titre: string; total_liked: number }>({
    titre: stats.mostLikedSong?.titre || 'Aucun titre',
    total_liked: stats.mostLikedSong?.total_liked || 0,
  });
  const [loadingMostLiked, setLoadingMostLiked] = useState(false);
  const [mostLikedSuccess, setMostLikedSuccess] = useState(false);

  useEffect(() => {
    if (stats.mostLikedSong?.titre) {
      setMostLiked({
        titre: stats.mostLikedSong.titre,
        total_liked: stats.mostLikedSong.total_liked || 0,
      });
    }
  }, [stats.mostLikedSong]);

  const [selectedSongForPlays, setSelectedSongForPlays] = useState<string>('');
  const [testedPlays, setTestedPlays] = useState<{
    trackingIdSong: string;
    count: number;
    likes: number;
  } | null>(null);
  const [loadingPlays, setLoadingPlays] = useState(false);

  const [albumListenItems, setAlbumListenItems] = useState<
    Array<{ song: Song; album: Album; playCount: number; likeCount: number }>
  >([]);
  const [totalAlbumListens, setTotalAlbumListens] = useState<number>(stats.totalPlays || 0);
  const [totalAlbumLikes, setTotalAlbumLikes] = useState<number>(0);
  const [loadingAlbumListens, setLoadingAlbumListens] = useState(false);

  const [listenSearchTitle, setListenSearchTitle] = useState('');
  const [listenSearchResults, setListenSearchResults] = useState<SongListenRecord[]>([]);
  const [hasSearchedListens, setHasSearchedListens] = useState(false);
  const [loadingListenSearch, setLoadingListenSearch] = useState(false);
  const [selectedUserForListen, setSelectedUserForListen] = useState<string>(
    validListenUsers.find((a) => a.role === 'CLIENT')?.trackingId ||
      validListenUsers[0]?.trackingId ||
      '11111111-1111-1111-1111-111111111111'
  );
  const [registeringListen, setRegisteringListen] = useState(false);
  const [listenRegisterFeedback, setListenRegisterFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const [dashboardSongsPage, setDashboardSongsPage] = useState(1);
  const songsPerPage = 12;
  const totalDashboardPages = Math.max(1, Math.ceil(songs.length / songsPerPage));
  const paginatedDashboardSongs = songs.slice(
    (dashboardSongsPage - 1) * songsPerPage,
    dashboardSongsPage * songsPerPage
  );

  const loadAlbumListenStats = useCallback(async () => {
    if (!albums || albums.length === 0) {
      setAlbumListenItems([]);
      setTotalAlbumListens(0);
      setTotalAlbumLikes(0);
      return;
    }
    setLoadingAlbumListens(true);
    try {
      const res = await api.getAlbumSongsListenStats(albums, songs);
      setAlbumListenItems(res.items);
      setTotalAlbumListens(res.totalListens);
      setTotalAlbumLikes(res.totalLikes);
    } catch (err) {
      console.error('Erreur calcul écoutes/likes albums:', err);
    } finally {
      setLoadingAlbumListens(false);
    }
  }, [albums, songs]);

  const fetchMostLiked = useCallback(async () => {
    const candidates = registeredAlbumSongs.length > 0 ? registeredAlbumSongs : songs;
    if (candidates.length === 0) return;
    setLoadingMostLiked(true);
    try {
      const data = await api.getSongWithMostLike(candidates);
      if (data && data.titre) {
        setMostLiked(data);
        setMostLikedSuccess(true);
        setTimeout(() => setMostLikedSuccess(false), 2500);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMostLiked(false);
    }
  }, [registeredAlbumSongs, songs]);

  const handleTestPlays = async (uuidToTest?: string) => {
    const targetUuid = uuidToTest || selectedSongForPlays;
    if (!targetUuid) return;
    setLoadingPlays(true);
    try {
      const matched = registeredAlbumSongs.find((s) => s.trackingIdSong === targetUuid);
      const [count, likes] = await Promise.all([
        api.getSongPlays(targetUuid, matched?.titre),
        api.getSongLikesCount(targetUuid),
      ]);
      setTestedPlays({ trackingIdSong: targetUuid, count, likes });
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingPlays(false);
    }
  };

  const handleSearchListens = async (titleOverride?: string) => {
    const query = (titleOverride ?? listenSearchTitle).trim();
    if (!query) return;
    if (titleOverride !== undefined) setListenSearchTitle(titleOverride);
    setLoadingListenSearch(true);
    try {
      const results = await api.searchSongListens(query);
      const allowedSongIds = new Set(registeredAlbumSongs.map((s) => s.trackingIdSong));
      const filtered = results.filter((rec) => allowedSongIds.has(rec.songTrackingId));
      setListenSearchResults(filtered);
      setHasSearchedListens(true);
    } catch (err) {
      console.error(err);
      setListenSearchResults([]);
      setHasSearchedListens(true);
    } finally {
      setLoadingListenSearch(false);
    }
  };

  const handleRegisterListenManual = async () => {
    const songId = selectedSongForPlays || registeredAlbumSongs[0]?.trackingIdSong;
    const userId =
      selectedUserForListen ||
      validListenUsers.find((a) => a.role === 'CLIENT')?.trackingId ||
      validListenUsers[0]?.trackingId ||
      '11111111-1111-1111-1111-111111111111';
    if (!songId || !userId) return;

    setRegisteringListen(true);
    setListenRegisterFeedback(null);
    try {
      const res = await api.registerSongListen(userId, songId);
      setListenRegisterFeedback({ ok: res.success, text: res.message });
      if (res.success) {
        await Promise.all([
          handleTestPlays(songId),
          loadAlbumListenStats(),
          listenSearchTitle.trim() ? handleSearchListens(listenSearchTitle) : Promise.resolve(),
        ]);
      }
    } catch (err) {
      setListenRegisterFeedback({
        ok: false,
        text: err instanceof Error ? err.message : "Erreur d'enregistrement",
      });
    } finally {
      setRegisteringListen(false);
    }
  };

  useEffect(() => {
    fetchMostLiked();
  }, [fetchMostLiked]);

  useEffect(() => {
    loadAlbumListenStats();
  }, [loadAlbumListenStats]);

  useEffect(() => {
    if (
      registeredAlbumSongs.length > 0 &&
      !registeredAlbumSongs.some((s) => s.trackingIdSong === selectedSongForPlays)
    ) {
      setSelectedSongForPlays(registeredAlbumSongs[0].trackingIdSong);
    }
  }, [registeredAlbumSongs, selectedSongForPlays]);

  useEffect(() => {
    if (
      validListenUsers.length > 0 &&
      !validListenUsers.some((a) => a.trackingId === selectedUserForListen)
    ) {
      const clientOrFirst =
        validListenUsers.find((a) => a.role === 'CLIENT') || validListenUsers[0];
      if (clientOrFirst?.trackingId) {
        setSelectedUserForListen(clientOrFirst.trackingId);
      }
    }
  }, [validListenUsers, selectedUserForListen]);

  const handlePlayAlbumSong = (song: Song) => {
    if (onPlaySong) onPlaySong(song);
    setTimeout(() => {
      loadAlbumListenStats();
    }, 800);
  };

  const artistsTotal = stats.artistsCount !== undefined ? stats.artistsCount : artists.length;

  const metricItems: Array<{
    label: string;
    value: number;
    sublabel: string;
    route: AdminRoute;
    icon: React.ReactNode;
    accentColor: string;
    badgeClasses: string;
  }> = [
    {
      label: 'Morceaux',
      value: stats.songsCount,
      sublabel: showEndpoints ? '/song/getAll' : 'Titres au catalogue',
      route: 'manage_songs',
      icon: <Music size={15} />,
      accentColor: '#1B499B',
      badgeClasses: 'bg-[#1B499B]/10 text-[#1B499B] dark:bg-blue-950/60 dark:text-blue-400',
    },
    {
      label: 'Artistes',
      value: artistsTotal,
      sublabel: showEndpoints ? '/user/allArtist' : 'Comptes enregistrés',
      route: 'manage_artists',
      icon: <Users size={15} />,
      accentColor: '#EA580C',
      badgeClasses: 'bg-[#EA580C]/10 text-[#EA580C] dark:bg-orange-950/60 dark:text-orange-400',
    },
    {
      label: 'Albums',
      value: stats.albumsCount,
      sublabel: showEndpoints ? '/albums/all' : 'Discographies',
      route: 'manage_albums',
      icon: <Disc size={15} />,
      accentColor: '#0D9488',
      badgeClasses: 'bg-[#0D9488]/10 text-[#0D9488] dark:bg-teal-950/60 dark:text-teal-400',
    },
    {
      label: 'Catégories',
      value: stats.categoriesCount || 0,
      sublabel: showEndpoints ? '/categorie/getAll' : 'Genres musicaux',
      route: 'manage_categories',
      icon: <Tag size={15} />,
      accentColor: '#D97706',
      badgeClasses: 'bg-[#D97706]/10 text-[#D97706] dark:bg-amber-950/60 dark:text-amber-400',
    },
    {
      label: 'Playlists',
      value: stats.playlistsCount,
      sublabel: showEndpoints ? '/playlist/all' : 'Sélections éditoriales',
      route: 'manage_playlists',
      icon: <ListPlus size={15} />,
      accentColor: '#7C3AED',
      badgeClasses: 'bg-[#7C3AED]/10 text-[#7C3AED] dark:bg-violet-950/60 dark:text-violet-400',
    },
    {
      label: 'Diffusions',
      value: stats.notificationsCount,
      sublabel: 'Annonces envoyées',
      route: 'notification',
      icon: <BellRing size={15} />,
      accentColor: '#E11D48',
      badgeClasses: 'bg-[#E11D48]/10 text-[#E11D48] dark:bg-rose-950/60 dark:text-rose-400',
    },
  ];

  const matchedTopSong = registeredAlbumSongs.find(
    (s) =>
      s.titre.toLowerCase() === mostLiked.titre.toLowerCase() ||
      s.titre.toLowerCase().includes(mostLiked.titre.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-8">
      {/* Studio Overview Bar */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="h-11 w-11 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0 p-1.5">
            <img
              src="/images/titan.png"
              alt="Titan Tunes"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/images/titan-t.png';
              }}
            />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-white tracking-tight truncate">
              Vue d&apos;ensemble du catalogue
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Suivi des sorties, écoutes, artistes inscrits et règles d&apos;accès mobile.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('add_album')}
            className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition cursor-pointer flex items-center gap-1.5"
          >
            <Disc size={14} />
            <span>Nouvel album</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('add_song')}
            className="px-3.5 py-2 rounded-lg bg-[#EA580C] hover:bg-[#c2410c] text-white text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
          >
            <Plus size={14} />
            <span>Publier un morceau</span>
          </button>
        </div>
      </div>

      {/* Technical Server Ribbon (Developer mode only) */}
      {showEndpoints && (
        <div className="bg-white dark:bg-[#111827] px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 min-w-0">
            <Terminal size={16} className="text-slate-500 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-900 dark:text-white">API Catalogue :</span>
                <span className="font-mono text-slate-500 dark:text-slate-400 truncate">
                  {backendConfig?.swaggerUrl || 'https://titan-tune-backend-kd.onrender.com/swagger-ui/index.html'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {backendConfig?.isConnected
                  ? `Serveur joignable · latence ${backendConfig.latency || 0} ms`
                  : 'Vérification de connexion en cours'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('swagger_view')}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium transition flex items-center gap-1.5 cursor-pointer"
            >
              <Globe size={13} />
              <span>Spécification</span>
            </button>
            <button
              type="button"
              onClick={onOpenSwaggerSettings}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium transition flex items-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal size={13} />
              <span>Configurer</span>
            </button>
            <a
              href={backendConfig?.swaggerUrl || 'https://titan-tune-backend-kd.onrender.com/swagger-ui/index.html'}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-black text-white font-medium transition flex items-center gap-1.5"
            >
              <span>Swagger UI</span>
              <ExternalLink size={12} />
            </a>
          </div>
        </div>
      )}

      {/* Pending Artist Approvals Banner */}
      {pendingApprovalsCount > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#D97706]/15 text-[#D97706] flex items-center justify-center shrink-0">
              <CheckCircle size={16} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                {pendingApprovalsCount} demande{pendingApprovalsCount > 1 ? 's' : ''} d&apos;approbation artiste en attente
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Albums ou morceaux soumis par les artistes avant publication sur le catalogue.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('approvals')}
            className="px-3.5 py-2 rounded-lg bg-[#D97706] hover:bg-[#b45309] text-white text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <span>Examiner les demandes</span>
            <ChevronRight size={14} />
          </button>
        </div>
      )}

      {/* 6-Column Module-Colored Metric Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {metricItems.map((m) => (
          <button
            key={m.label}
            type="button"
            onClick={() => onNavigate(m.route)}
            style={{ borderTopColor: m.accentColor }}
            className="bg-white dark:bg-[#111827] p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 border-t-[3px] hover:border-slate-300 dark:hover:border-slate-700 transition text-left cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span className="truncate">{m.label}</span>
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${m.badgeClasses}`}>
                {m.icon}
              </span>
            </div>
            <div className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-2">
              {m.value.toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {m.sublabel}
            </div>
          </button>
        ))}
      </div>

      {/* Section: Performances & Statistiques */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white tracking-tight">
              Performances et écoutes
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Courbes d&apos;audience, titre plébiscité et détail par morceau d&apos;album.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {typeof stats.totalEcouteAll === 'number' && (
              <div className="px-3 py-1 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 tabular-nums">
                <Headphones size={13} className="text-[#1B499B]" />
                <span>Total plateforme :</span>
                <strong className="font-display text-slate-900 dark:text-white">
                  {stats.totalEcouteAll.toLocaleString()}
                </strong>
              </div>
            )}
            {showEndpoints && (
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                /stats/totalEcouteAll · /stats/nbrTotalEcoute
              </span>
            )}
          </div>
        </div>

        <StatsCurvesPanel
          albumListenItems={albumListenItems}
          albums={albums}
          songs={songs}
          loading={loadingAlbumListens}
        />

        {/* Two Highlight & Inspector Panels */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Top liked track */}
          <div className="bg-white dark:bg-[#111827] p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Titre le plus apprécié
                </span>
                <button
                  type="button"
                  onClick={fetchMostLiked}
                  disabled={loadingMostLiked}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw size={12} className={loadingMostLiked ? 'animate-spin' : ''} />
                  <span>Actualiser</span>
                </button>
              </div>

              <div>
                <h4 className="font-display text-xl font-semibold text-slate-900 dark:text-white break-words">
                  {mostLiked.titre}
                </h4>
                <div className="flex items-center gap-3 mt-1.5 text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Heart size={14} className="text-rose-600" fill={mostLiked.total_liked > 0 ? 'currentColor' : 'none'} />
                    <span>
                      {mostLiked.total_liked.toLocaleString()} like{mostLiked.total_liked > 1 ? 's' : ''}
                    </span>
                  </span>
                  {mostLikedSuccess && (
                    <span className="text-xs text-emerald-600 font-medium inline-flex items-center gap-1">
                      <CheckCircle size={12} /> Mis à jour
                    </span>
                  )}
                </div>
                {showEndpoints && (
                  <p className="text-[11px] font-mono text-slate-400 mt-1">
                    GET /stats/nbrLikeForOneSong/{'{songTrackingId}'}
                  </p>
                )}
              </div>
            </div>

            <div className="pt-3 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  if (matchedTopSong) {
                    handlePlayAlbumSong(matchedTopSong);
                  } else if (registeredAlbumSongs[0]) {
                    handlePlayAlbumSong(registeredAlbumSongs[0]);
                  }
                }}
                disabled={!matchedTopSong && registeredAlbumSongs.length === 0}
                className="px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-black disabled:opacity-40 text-white text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
              >
                <Play size={12} fill="currentColor" />
                <span>Écouter</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('manage_songs')}
                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 transition cursor-pointer"
              >
                <span>Ouvrir le catalogue</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {/* Track inspector */}
          <div className="bg-white dark:bg-[#111827] p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Vérifier un morceau d&apos;album
                </span>
                {showEndpoints && (
                  <span className="text-[11px] font-mono text-slate-400 truncate">
                    /stats/nbrTotalEcoute
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                <select
                  value={selectedSongForPlays}
                  onChange={(e) => {
                    setSelectedSongForPlays(e.target.value);
                    handleTestPlays(e.target.value);
                  }}
                  className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-[#1B499B]"
                >
                  {registeredAlbumSongs.length === 0 ? (
                    <option value="">Aucune chanson d&apos;album enregistré</option>
                  ) : (
                    registeredAlbumSongs.map((s) => (
                      <option key={s.trackingIdSong} value={s.trackingIdSong}>
                        {s.titre} ({s.albumTitle})
                      </option>
                    ))
                  )}
                </select>
                <button
                  type="button"
                  onClick={() => handleTestPlays()}
                  disabled={loadingPlays || registeredAlbumSongs.length === 0}
                  className="px-3.5 py-2 rounded-lg bg-[#1B499B] hover:bg-[#163c80] disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5 transition cursor-pointer shrink-0"
                >
                  {loadingPlays ? <RefreshCw size={12} className="animate-spin" /> : null}
                  <span>Consulter</span>
                </button>
              </div>

              {testedPlays ? (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Headphones size={13} />
                      Écoutes
                    </span>
                    <span className="font-display text-base font-bold text-slate-900 dark:text-white tabular-nums">
                      {testedPlays.count.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Heart size={13} className="text-rose-600" />
                      Likes
                    </span>
                    <span className="font-display text-base font-bold text-slate-900 dark:text-white tabular-nums">
                      {testedPlays.likes.toLocaleString()}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400 dark:text-slate-500 py-2">
                  Sélectionnez un titre pour afficher ses compteurs en temps réel.
                </p>
              )}
            </div>

            <div className="pt-3 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 tabular-nums">
              <span>Cumul des albums enregistrés</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {loadingAlbumListens
                  ? '...'
                  : `${totalAlbumListens.toLocaleString()} écoute${totalAlbumListens > 1 ? 's' : ''} · ${totalAlbumLikes.toLocaleString()} like${totalAlbumLikes > 1 ? 's' : ''}`}
              </span>
            </div>
          </div>
        </div>

        {/* Structured Table: Album tracks listens & likes + History tools */}
        <div className="bg-white dark:bg-[#111827] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Relevé d&apos;écoutes par morceau
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                {registeredAlbumSongs.length} titre{registeredAlbumSongs.length > 1 ? 's' : ''} sur {albums.length} album{albums.length > 1 ? 's' : ''} · {loadingAlbumListens ? '...' : `${totalAlbumListens.toLocaleString()} écoutes`} · {loadingAlbumListens ? '...' : `${totalAlbumLikes.toLocaleString()} likes`}
              </p>
            </div>
            <button
              type="button"
              onClick={loadAlbumListenStats}
              disabled={loadingAlbumListens}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
            >
              <RefreshCw size={12} className={loadingAlbumListens ? 'animate-spin' : ''} />
              <span>Actualiser</span>
            </button>
          </div>

          {loadingAlbumListens && albumListenItems.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
              <RefreshCw size={14} className="animate-spin text-slate-400" />
              <span>Chargement des compteurs...</span>
            </div>
          ) : albumListenItems.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Aucun morceau rattaché à un album enregistré.
            </div>
          ) : (
            <div className="max-h-72 overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2 px-4">Morceau &amp; Album</th>
                    <th className="py-2 px-3 text-right">Écoutes</th>
                    <th className="py-2 px-3 text-right">Likes</th>
                    <th className="py-2 px-4 text-right">Écoute</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                  {albumListenItems.map(({ song, album, playCount, likeCount }) => (
                    <tr
                      key={song.trackingIdSong}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={album.imageAlbum || song.imageAlbum || '/images/titan-t.png'}
                            alt={album.titreAlbum}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-md object-cover border border-slate-200 dark:border-slate-700 shrink-0 bg-white"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = '/images/titan-t.png';
                            }}
                          />
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 dark:text-white truncate">
                              {song.titre}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {album.titreAlbum} · {song.artiste}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-medium text-slate-800 dark:text-slate-200">
                        {playCount.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-medium text-slate-600 dark:text-slate-300">
                        {likeCount.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handlePlayAlbumSong(song)}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-[#EA580C] hover:border-[#EA580C]/40 hover:bg-orange-50 dark:hover:bg-orange-950/30 transition cursor-pointer"
                          title={`Écouter "${song.titre}"`}
                        >
                          <Play size={12} fill="currentColor" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Search history & Manual listen recording */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                Rechercher l&apos;historique par titre
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSearchListens();
                }}
                className="flex gap-2"
              >
                <div className="relative flex-1">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={listenSearchTitle}
                    onChange={(e) => setListenSearchTitle(e.target.value)}
                    placeholder="Nom d'un morceau..."
                    className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-[#1B499B]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loadingListenSearch || !listenSearchTitle.trim()}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-black disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5 transition cursor-pointer shrink-0"
                >
                  {loadingListenSearch ? <RefreshCw size={12} className="animate-spin" /> : null}
                  <span>Rechercher</span>
                </button>
              </form>

              {registeredAlbumSongs.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                  <span>Exemples :</span>
                  {registeredAlbumSongs.slice(0, 3).map((s) => (
                    <button
                      key={s.trackingIdSong}
                      type="button"
                      onClick={() => handleSearchListens(s.titre)}
                      className="text-slate-700 dark:text-slate-300 hover:text-[#EA580C] underline underline-offset-2 truncate max-w-[140px] cursor-pointer"
                    >
                      {s.titre}
                    </button>
                  ))}
                </div>
              )}

              {hasSearchedListens && (
                <div className="max-h-40 overflow-y-auto space-y-1.5 pt-1">
                  {listenSearchResults.length === 0 ? (
                    <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 text-center text-[11px] text-slate-500">
                      Aucune écoute enregistrée pour « {listenSearchTitle} ».
                    </div>
                  ) : (
                    listenSearchResults.map((rec) => {
                      const matchedSong = registeredAlbumSongs.find(
                        (s) => s.trackingIdSong === rec.songTrackingId
                      );
                      const matchedUser = validListenUsers.find(
                        (a) => a.trackingId === rec.userTrackingId
                      );
                      const formattedDate = rec.listenedAt
                        ? new Date(rec.listenedAt).toLocaleString('fr-FR', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })
                        : '—';
                      return (
                        <div
                          key={rec.trackingId}
                          className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 dark:text-white truncate">
                              {matchedSong
                                ? `${matchedSong.titre} (${matchedSong.albumTitle})`
                                : `Morceau ${rec.songTrackingId.slice(0, 8)}`}
                            </p>
                            <p className="text-[10px] text-slate-500 truncate">
                              Auditeur :{' '}
                              {matchedUser
                                ? matchedUser.alias || `${matchedUser.firstName} ${matchedUser.lastName}`
                                : rec.userTrackingId}
                            </p>
                          </div>
                          <span className="text-[11px] font-mono text-slate-500 tabular-nums shrink-0">
                            {formattedDate}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2.5 flex flex-col justify-between">
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                  Enregistrer une lecture manuellement
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">
                      Auditeur / Compte
                    </label>
                    <select
                      value={selectedUserForListen}
                      onChange={(e) => setSelectedUserForListen(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-[#1B499B]"
                    >
                      {validListenUsers.map((a) => (
                        <option key={a.trackingId} value={a.trackingId}>
                          {a.alias || `${a.firstName} ${a.lastName}`} ({a.role || 'USER'})
                        </option>
                      ))}
                      {!validListenUsers.some(
                        (a) => a.trackingId === '11111111-1111-1111-1111-111111111111'
                      ) && (
                        <option value="11111111-1111-1111-1111-111111111111">
                          Client Test (11111111...)
                        </option>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">
                      Morceau d&apos;album
                    </label>
                    <select
                      value={selectedSongForPlays}
                      onChange={(e) => setSelectedSongForPlays(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-[#1B499B]"
                    >
                      {registeredAlbumSongs.length === 0 ? (
                        <option value="">Aucun morceau disponible</option>
                      ) : (
                        registeredAlbumSongs.map((s) => (
                          <option key={s.trackingIdSong} value={s.trackingIdSong}>
                            {s.titre} ({s.albumTitle})
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-500">
                  La lecture dans le lecteur enregistre aussi l&apos;écoute.
                </span>
                <button
                  type="button"
                  onClick={handleRegisterListenManual}
                  disabled={registeringListen || registeredAlbumSongs.length === 0}
                  className="px-3 py-1.5 rounded-lg bg-[#0D9488] hover:bg-[#0f766e] disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5 transition cursor-pointer shrink-0"
                >
                  {registeringListen ? (
                    <RefreshCw size={12} className="animate-spin" />
                  ) : (
                    <Headphones size={12} />
                  )}
                  <span>Enregistrer l&apos;écoute</span>
                </button>
              </div>

              {listenRegisterFeedback && (
                <div
                  className={`p-2 rounded-lg text-[11px] font-medium border ${
                    listenRegisterFeedback.ok
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}
                >
                  {listenRegisterFeedback.text}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section: Catalogue Récent */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white tracking-tight">
              Catalogue des morceaux
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {songs.length} titre{songs.length > 1 ? 's' : ''} · Page {dashboardSongsPage} sur {totalDashboardPages}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('manage_songs')}
            className="text-xs font-medium text-[#EA580C] hover:text-[#c2410c] flex items-center gap-1 transition cursor-pointer"
          >
            <span>Gérer tous les morceaux</span>
            <ChevronRight size={14} />
          </button>
        </div>

        {songs.length === 0 ? (
          <div className="p-8 text-center bg-white dark:bg-[#111827] rounded-xl border border-slate-200 dark:border-slate-800">
            <Music className="mx-auto text-slate-300 dark:text-slate-600 mb-2" size={26} />
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Aucun morceau dans le catalogue
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {paginatedDashboardSongs.map((song) => (
                <div
                  key={song.trackingIdSong}
                  className="bg-white dark:bg-[#111827] p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition group flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-slate-50 dark:bg-slate-900 mb-2.5 border border-slate-100 dark:border-slate-800">
                      <img
                        src={song.imageAlbum || '/images/titan-t.png'}
                        alt={song.titre}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full transition-transform duration-300 group-hover:scale-[1.03] ${
                          !song.imageAlbum || song.imageAlbum.includes('titan-t')
                            ? 'object-contain p-3 bg-white dark:bg-slate-900'
                            : 'object-cover'
                        }`}
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          img.src = '/images/titan-t.png';
                          img.className = 'w-full h-full object-contain p-3 bg-white dark:bg-slate-900';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => onPlaySong && onPlaySong(song)}
                        className="absolute inset-0 bg-slate-950/35 opacity-0 group-hover:opacity-100 flex items-center justify-center transition cursor-pointer"
                        title={`Écouter ${song.titre}`}
                      >
                        <span className="w-9 h-9 rounded-full bg-[#EA580C] text-white flex items-center justify-center shadow-md">
                          <Play size={16} fill="currentColor" className="ml-0.5" />
                        </span>
                      </button>
                      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-slate-950/75 text-[10px] font-mono text-white tabular-nums">
                        {song.duree || '3:20'}
                      </span>
                    </div>

                    <h4
                      className="text-xs font-semibold text-slate-900 dark:text-white truncate"
                      title={song.titre}
                    >
                      {song.titre}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {song.artiste}
                    </p>
                  </div>

                  <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="truncate">
                      {(song.plays || 0).toLocaleString()} éc. · {(song.likes || 0).toLocaleString()} likes
                    </span>
                    <button
                      type="button"
                      onClick={() => onPlaySong && onPlaySong(song)}
                      className="p-1 rounded text-slate-400 hover:text-[#EA580C] transition cursor-pointer shrink-0"
                      title="Lire"
                    >
                      <Play size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {totalDashboardPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-white dark:bg-[#111827] rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                  {(dashboardSongsPage - 1) * songsPerPage + 1}–
                  {Math.min(dashboardSongsPage * songsPerPage, songs.length)} sur {songs.length} morceaux
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDashboardSongsPage((p) => Math.max(1, p - 1))}
                    disabled={dashboardSongsPage === 1}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft size={12} />
                    <span>Précédent</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalDashboardPages }, (_, i) => i + 1).map((pNum) => (
                      <button
                        key={pNum}
                        type="button"
                        onClick={() => setDashboardSongsPage(pNum)}
                        className={`w-7 h-7 rounded-lg text-xs font-medium tabular-nums transition cursor-pointer flex items-center justify-center ${
                          dashboardSongsPage === pNum
                            ? 'bg-slate-900 dark:bg-[#EA580C] text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {pNum}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setDashboardSongsPage((p) => Math.min(totalDashboardPages, p + 1))}
                    disabled={dashboardSongsPage === totalDashboardPages}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition flex items-center gap-1 cursor-pointer"
                  >
                    <span>Suivant</span>
                    <ChevronRight size={12} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Section: Artistes du label */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white tracking-tight">
              Artistes enregistrés
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {artists.length} compte{artists.length > 1 ? 's' : ''} actif{artists.length > 1 ? 's' : ''}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('register_artist')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-xs transition flex items-center gap-1.5 cursor-pointer"
            >
              <UserCheck size={13} />
              <span>Nouvel artiste</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('manage_artists')}
              className="text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-medium transition flex items-center gap-1 cursor-pointer"
            >
              <span>Annuaire</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>

        {artists.length === 0 ? (
          <div className="bg-white dark:bg-[#111827] p-6 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-2">
            <UserCheck size={24} className="text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Aucun artiste enregistré pour le moment
            </p>
            <p className="text-xs text-slate-400">
              Inscrivez vos artistes pour leur rattacher leurs albums et leurs titres.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('register_artist')}
              className="mt-2 px-3.5 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-medium hover:bg-[#c2410c] transition cursor-pointer"
            >
              Inscrire un premier artiste
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {artists.slice(0, 6).map((artist) => (
              <div
                key={artist.trackingId || artist.alias}
                className="bg-white dark:bg-[#111827] p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-display font-semibold text-sm flex items-center justify-center shrink-0">
                    {artist.alias
                      ? artist.alias.charAt(0).toUpperCase()
                      : artist.firstName
                      ? artist.firstName.charAt(0).toUpperCase()
                      : 'A'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {artist.alias || `${artist.firstName} ${artist.lastName}`}
                      </h4>
                      <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                        Actif
                      </span>
                    </div>
                    {(artist.firstName || artist.lastName) && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {artist.firstName} {artist.lastName}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      {artist.email || artist.phone || 'Aucune coordonnée'}
                    </p>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                    <KeyRound size={12} className="text-slate-400" />
                    <span className="truncate max-w-[120px]">{artist.connectionCode || 'ART-KEY'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('add_album')}
                    className="text-xs text-[#1B499B] dark:text-blue-400 hover:underline font-medium flex items-center gap-1 transition cursor-pointer"
                  >
                    <Disc size={12} />
                    <span>Créer un album</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section: Opérations & Raccourcis (Consolidated 3-Column Directory) */}
      <section className="space-y-3">
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white tracking-tight">
          Opérations et gestion du catalogue
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Column 1: Création */}
          <div className="bg-white dark:bg-[#111827] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Création de contenu
              </h4>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {[
                {
                  label: 'Ajouter un morceau',
                  desc: 'Audio, album et genre musical',
                  route: 'add_song' as AdminRoute,
                  icon: <Music size={15} className="text-slate-500" />,
                },
                {
                  label: 'Créer un album',
                  desc: 'Titre, artiste et pochette officielle',
                  route: 'add_album' as AdminRoute,
                  icon: <Disc size={15} className="text-slate-500" />,
                },
                {
                  label: 'Inscrire un artiste',
                  desc: 'Fiche artiste et code d’accès',
                  route: 'register_artist' as AdminRoute,
                  icon: <UserCheck size={15} className="text-slate-500" />,
                },
                {
                  label: 'Créer une playlist',
                  desc: 'Sélection publique ou privée',
                  route: 'add_playlist' as AdminRoute,
                  icon: <ListPlus size={15} className="text-slate-500" />,
                },
              ].map((item) => (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.icon}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white group-hover:text-[#EA580C] transition truncate">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={14} className="text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Column 2: Catalogue & Éditorial */}
          <div className="bg-white dark:bg-[#111827] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Catalogue et diffusion
              </h4>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {[
                {
                  label: `Catalogue des morceaux (${stats.songsCount})`,
                  desc: 'Écouter, modifier ou remplacer l’audio',
                  route: 'manage_songs' as AdminRoute,
                  icon: <Layers size={15} className="text-slate-500" />,
                },
                {
                  label: `Albums & discographies (${stats.albumsCount})`,
                  desc: 'Mettre à jour titres et pochettes',
                  route: 'manage_albums' as AdminRoute,
                  icon: <Disc size={15} className="text-slate-500" />,
                },
                {
                  label: 'Diffuser une annonce',
                  desc: 'Notification push aux auditeurs',
                  route: 'notification' as AdminRoute,
                  icon: <BellRing size={15} className="text-slate-500" />,
                },
                {
                  label: 'Accueil mobile & News',
                  desc: 'Bannière vedette et visuel d’ouverture',
                  route: 'news' as AdminRoute,
                  icon: <Newspaper size={15} className="text-slate-500" />,
                },
              ].map((item) => (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.icon}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white group-hover:text-[#EA580C] transition truncate">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={14} className="text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Column 3: Monétisation & Structure */}
          <div className="bg-white dark:bg-[#111827] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Accès VIP et classement
              </h4>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {[
                {
                  label: 'Accès Albums (Gratuit / VIP)',
                  desc: '1er album gratuit, suivants en VIP',
                  route: 'album_access_manager' as AdminRoute,
                  icon: <Shield size={15} className="text-slate-500" />,
                },
                {
                  label: 'Accès Morceaux (Gratuit / VIP)',
                  desc: 'Règles d’écoute libre ou premium',
                  route: 'song_access_manager' as AdminRoute,
                  icon: <Mic2 size={15} className="text-slate-500" />,
                },
                {
                  label: `Catégories & genres (${stats.categoriesCount || 0})`,
                  desc: 'Organisation des styles musicaux',
                  route: 'manage_categories' as AdminRoute,
                  icon: <Tag size={15} className="text-slate-500" />,
                },
                {
                  label: `Playlists (${stats.playlistsCount})`,
                  desc: 'Visibilité et ordre des titres',
                  route: 'manage_playlists' as AdminRoute,
                  icon: <ListPlus size={15} className="text-slate-500" />,
                },
              ].map((item) => (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.icon}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white group-hover:text-[#EA580C] transition truncate">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={14} className="text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Technical routes bar (Developer mode only) */}
        {showEndpoints && (
          <div className="bg-white dark:bg-[#111827] p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Endpoints actifs :
              </span>
              <span className="font-mono text-slate-500">/song/update</span>
              <span className="font-mono text-slate-500">/song/updateAudio</span>
              <span className="font-mono text-slate-500">/albums/update</span>
              <span className="font-mono text-slate-500">/albums/updateImage</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('api_console')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Terminal size={13} />
              <span>Ouvrir la console API</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
