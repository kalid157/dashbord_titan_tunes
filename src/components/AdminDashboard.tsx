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
  Radio,
  Sparkles,
  TrendingUp,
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
  Zap,
  ChevronLeft,
  LayoutGrid,
  Search,
  History,
  Newspaper,
} from 'lucide-react';
import { api } from '../services/api';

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
}) => {
  // Chansons appartenant uniquement aux albums enregistrés
  const registeredAlbumSongs = useMemo(() => {
    if (!albums || albums.length === 0) return [];
    const albumById = new Map<string, Album>();
    albums.forEach((alb) => {
      const id = alb.trackingId || alb.trackingIdAlbum || '';
      if (id) albumById.set(id, alb);
    });

    const seen = new Set<string>();
    const list: Array<Song & { albumTitle: string; albumCover: string }> = [];

    // Collect from album.songs first, then songs matching albumTrackingId
    albums.forEach((alb) => {
      const albId = alb.trackingId || alb.trackingIdAlbum || '';
      const albSongs = (alb.songs && alb.songs.length > 0)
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

  // Utilisateurs valides (exclut les anciens IDs factices quand les utilisateurs réels sont chargés)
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

  // Compteur d'écoutes & likes par chanson (albums enregistrés uniquement)
  const [selectedSongForPlays, setSelectedSongForPlays] = useState<string>('');
  const [testedPlays, setTestedPlays] = useState<{
    trackingIdSong: string;
    count: number;
    likes: number;
  } | null>(null);
  const [loadingPlays, setLoadingPlays] = useState(false);

  // Agrégation réelle par chanson des albums enregistrés : écoutes & likes
  const [albumListenItems, setAlbumListenItems] = useState<
    Array<{ song: Song; album: Album; playCount: number; likeCount: number }>
  >([]);
  const [totalAlbumListens, setTotalAlbumListens] = useState<number>(stats.totalPlays || 0);
  const [totalAlbumLikes, setTotalAlbumLikes] = useState<number>(0);
  const [loadingAlbumListens, setLoadingAlbumListens] = useState(false);

  // /songEcouter/search/{title} & /songEcouter/register/{user}/{song} state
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

  // Pagination for Catalogue Complet (2 rows of 6 cards = 12 items)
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

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-200">
      {/* Header Banner (Solid Color - No Gradient) */}
      <div className="p-5 md:p-6 rounded-2xl bg-[#FF8A00] text-white shadow-lg shadow-orange-500/15 relative overflow-hidden">
        <div className="flex items-center gap-4 relative z-10">
          <div className="h-14 px-3 rounded-2xl bg-[#FFFFFF] flex items-center justify-center shrink-0 border border-white/30 shadow-xs">
            <img
              src="/assets/aistudio/titan_94e3d477.png"
              alt="Titan"
              className="h-9 w-auto object-contain"
            />
          </div>
          <div className="flex-1">
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white">
              Gestion du contenu
            </h2>
            <p className="text-xs md:text-sm text-white/90 font-medium mt-0.5">
              Ajoutez albums, songs, playlists
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 text-xs font-medium backdrop-blur-sm border border-white/20">
            <Radio size={14} className="text-white animate-pulse" />
            <span>{showEndpoints ? 'Swagger Render' : 'Catalogue en ligne'}</span>
          </div>
        </div>
      </div>

      {/* Swagger Quick Connection Ribbon (Only visible in Developer mode or minimal) */}
      {showEndpoints && (
        <div className="bg-white p-3 rounded-2xl border border-gray-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs animate-in fade-in duration-150">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[#85EA2D]/20 text-lime-700 flex items-center justify-center font-bold font-mono shrink-0">
              S
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-gray-900">Swagger OpenAPI :</span>
                <span className="font-mono text-gray-500 truncate">
                  {backendConfig?.swaggerUrl || 'https://titan-tune-backend-kd.onrender.com/swagger-ui/index.html'}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5 text-[11px]">
                <span
                  className={`flex items-center gap-1 font-semibold ${
                    backendConfig?.isConnected ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      backendConfig?.isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                    }`}
                  />
                  {backendConfig?.isConnected
                    ? `Connecté à Render (${backendConfig.latency}ms)`
                    : 'Backend Render en cours de connexion'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onNavigate('swagger_view')}
              className="px-2.5 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold transition flex items-center gap-1 text-xs"
            >
              <Globe size={13} />
              <span>Spécification</span>
            </button>

            <button
              onClick={onOpenSwaggerSettings}
              className="px-2.5 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#FF8A00] font-semibold transition flex items-center gap-1 text-xs"
              title="Configurer l'URL et le mode proxy"
            >
              <SlidersHorizontal size={13} />
              <span>Régler</span>
            </button>

            <a
              href={backendConfig?.swaggerUrl || 'https://titan-tune-backend-kd.onrender.com/swagger-ui/index.html'}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-xl bg-[#85EA2D] hover:bg-[#77d526] text-gray-950 font-bold transition flex items-center gap-1 text-xs shadow-xs"
            >
              <span>Swagger UI</span>
              <ExternalLink size={12} />
            </a>
          </div>
        </div>
      )}

      {/* Quick Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <button
          onClick={() => onNavigate('manage_songs')}
          className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm hover:border-orange-200 transition text-left group cursor-pointer"
        >
          <div className="flex items-center justify-between text-gray-500 text-xs font-medium">
            <span>Morceaux</span>
            <Music size={14} className="text-[#6B4EFF] group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-xl font-bold text-gray-900 mt-1">{stats.songsCount}</div>
          <div className="text-[10px] text-emerald-600 font-medium mt-0.5 flex items-center gap-1">
            <TrendingUp size={10} /> {showEndpoints ? '/song/getAll' : 'Catalogue complet'}
          </div>
        </button>

        <button
          onClick={() => onNavigate('manage_artists')}
          className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm hover:border-orange-200 transition text-left group cursor-pointer"
        >
          <div className="flex items-center justify-between text-gray-500 text-xs font-medium">
            <span>Artistes</span>
            <UserCheck size={14} className="text-[#FF8A00] group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-xl font-bold text-gray-900 mt-1">{stats.artistsCount !== undefined ? stats.artistsCount : artists.length}</div>
          <div className="text-[10px] text-orange-600 font-medium mt-0.5 flex items-center gap-1">
            <KeyRound size={10} /> {showEndpoints ? '/user/allArtist' : 'Comptes enregistrés'}
          </div>
        </button>

        <button
          onClick={() => onNavigate('manage_albums')}
          className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm hover:border-orange-200 transition text-left group cursor-pointer"
        >
          <div className="flex items-center justify-between text-gray-500 text-xs font-medium">
            <span>Albums</span>
            <Disc size={14} className="text-[#00BFA6] group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-xl font-bold text-gray-900 mt-1">{stats.albumsCount}</div>
          <div className="text-[10px] text-teal-600 font-medium mt-0.5">
            {showEndpoints ? '/albums/all' : 'Discographie'}
          </div>
        </button>

        <button
          onClick={() => onNavigate('manage_categories')}
          className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm hover:border-orange-200 transition text-left group cursor-pointer"
        >
          <div className="flex items-center justify-between text-gray-500 text-xs font-medium">
            <span>Catégories</span>
            <Tag size={14} className="text-amber-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-xl font-bold text-gray-900 mt-1">{stats.categoriesCount || 4}</div>
          <div className="text-[10px] text-amber-700 font-medium mt-0.5">
            {showEndpoints ? '/categorie/getAll' : 'Genres & styles'}
          </div>
        </button>

        <button
          onClick={() => onNavigate('manage_playlists')}
          className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm hover:border-orange-200 transition text-left group cursor-pointer"
        >
          <div className="flex items-center justify-between text-gray-500 text-xs font-medium">
            <span>Playlists</span>
            <ListPlus size={14} className="text-[#FF6B6B] group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-xl font-bold text-gray-900 mt-1">{stats.playlistsCount}</div>
          <div className="text-[10px] text-gray-400 font-medium mt-0.5">Publiques & Privées</div>
        </button>

        <button
          onClick={() => onNavigate('notification')}
          className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm hover:border-orange-200 transition text-left group cursor-pointer"
        >
          <div className="flex items-center justify-between text-gray-500 text-xs font-medium">
            <span>Diffusions</span>
            <BellRing size={14} className="text-[#FF8A00] group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-xl font-bold text-gray-900 mt-1">{stats.notificationsCount}</div>
          <div className="text-[10px] text-orange-600 font-medium mt-0.5">Notifications</div>
        </button>
      </div>

      {/* ======================================================== */}
      {/* SECTION: STATISTIQUES & PERFORMANCES */}
      {/* ======================================================== */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider flex items-center gap-1.5">
            <TrendingUp size={14} className="text-[#FF8A00]" />
            <span>Performances & Statistiques</span>
          </h3>
          {showEndpoints && (
            <span className="text-[11px] font-mono text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
              GET /stats/nbrTotalEcoute/{'{trackingIdSong}'} &amp; /stats/nbrLikeForOneSong/{'{songTrackingId}'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* CARD 1: Chanson la plus likée */}
          <div className="bg-rose-50 dark:bg-[#111827] p-4 rounded-2xl border border-rose-200 dark:border-rose-900/50 shadow-sm relative overflow-hidden flex flex-col justify-between">
            <div className="space-y-3 relative z-10">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500 text-white text-[11px] font-bold shadow-xs">
                  <Heart size={12} fill="currentColor" />
                  <span>Chanson la plus likée</span>
                </span>

                <button
                  onClick={fetchMostLiked}
                  disabled={loadingMostLiked}
                  className="p-1 px-2.5 rounded-lg bg-white hover:bg-rose-100 text-gray-700 hover:text-rose-600 border border-rose-200 transition text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                  title="Actualiser la chanson la plus populaire"
                >
                  <RefreshCw size={11} className={loadingMostLiked ? 'animate-spin' : ''} />
                  <span>{showEndpoints ? 'Tester /stats/nbrLikeForOneSong' : 'Actualiser'}</span>
                </button>
              </div>

              <div>
                {showEndpoints && (
                  <div className="text-[11px] font-mono text-gray-500">GET /stats/nbrLikeForOneSong/{'{songTrackingId}'}</div>
                )}
                <h4 className="text-lg font-extrabold text-gray-900 mt-0.5 break-words">
                  {mostLiked.titre}
                </h4>
                <div className="flex items-center gap-2 mt-2">
                  <div className="px-2.5 py-1 rounded-xl bg-white border border-rose-200 shadow-xs flex items-center gap-1.5">
                    <Heart size={14} className="text-rose-600" fill="currentColor" />
                    <span className="text-xs font-bold text-rose-700">
                      {mostLiked.total_liked} Like{mostLiked.total_liked > 1 ? 's' : ''}
                    </span>
                  </div>
                  {mostLikedSuccess && (
                    <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1 animate-in fade-in">
                      <CheckCircle size={12} /> À jour
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-rose-200/60 mt-3 flex items-center justify-between gap-2 relative z-10">
              {(() => {
                const matchedSong = registeredAlbumSongs.find(
                  (s) =>
                    s.titre.toLowerCase() === mostLiked.titre.toLowerCase() ||
                    s.titre.toLowerCase().includes(mostLiked.titre.toLowerCase())
                );
                return (
                  <>
                    <button
                      onClick={() => {
                        if (matchedSong) {
                          handlePlayAlbumSong(matchedSong);
                        } else if (registeredAlbumSongs[0]) {
                          handlePlayAlbumSong(registeredAlbumSongs[0]);
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                    >
                      <Play size={12} fill="white" />
                      <span>Écouter le titre</span>
                    </button>
                    <button
                      onClick={() => onNavigate('manage_songs')}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-gray-800 text-xs font-semibold border border-rose-200 transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>Voir au catalogue</span>
                      <ChevronRight size={13} />
                    </button>
                  </>
                );
              })()}
            </div>
          </div>

          {/* CARD 2: Total d'écoutes & likes par chanson (Albums enregistrés uniquement) */}
          <div className="bg-purple-50 dark:bg-[#111827] p-4 rounded-2xl border border-purple-200 dark:border-purple-900/50 shadow-sm flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-600 text-white text-[11px] font-bold shadow-xs">
                  <Headphones size={12} />
                  <span>Écoutes &amp; Likes par chanson</span>
                </span>
                {showEndpoints && (
                  <span className="text-[10px] font-mono text-purple-700 bg-white px-2 py-0.5 rounded-lg border border-purple-200 truncate">
                    /stats/nbrTotalEcoute &amp; /nbrLikeForOneSong
                  </span>
                )}
              </div>

              <div>
                <p className="text-xs text-gray-600 mb-1.5 font-medium">
                  Consulter le total d&apos;écoutes et de likes d&apos;une chanson :
                </p>
                <div className="flex gap-2">
                  <select
                    value={selectedSongForPlays}
                    onChange={(e) => {
                      setSelectedSongForPlays(e.target.value);
                      handleTestPlays(e.target.value);
                    }}
                    className="flex-1 px-2.5 py-1.5 bg-white rounded-xl border border-purple-200 text-xs font-medium text-gray-900 outline-none focus:border-purple-500"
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
                    onClick={() => handleTestPlays()}
                    disabled={loadingPlays || registeredAlbumSongs.length === 0}
                    className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1 transition cursor-pointer shadow-xs"
                  >
                    {loadingPlays ? <RefreshCw size={12} className="animate-spin" /> : <Zap size={12} />}
                    <span>Consulter</span>
                  </button>
                </div>
              </div>

              {testedPlays ? (
                <div className="p-3 bg-white rounded-xl border border-purple-200 shadow-2xs space-y-1.5">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2 rounded-lg bg-purple-50 border border-purple-100 flex items-center justify-between">
                      <span className="text-[11px] text-gray-600 flex items-center gap-1">
                        <Headphones size={12} className="text-purple-600" />
                        Écoutes :
                      </span>
                      <span className="text-sm font-extrabold text-purple-700 font-mono">
                        {testedPlays.count.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-rose-50 border border-rose-100 flex items-center justify-between">
                      <span className="text-[11px] text-gray-600 flex items-center gap-1">
                        <Heart size={12} className="text-rose-600" fill="currentColor" />
                        Likes :
                      </span>
                      <span className="text-sm font-extrabold text-rose-700 font-mono">
                        {testedPlays.likes.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  {showEndpoints && (
                    <div className="text-[10px] text-gray-400 font-mono truncate">
                      songTrackingId: {testedPlays.trackingIdSong}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-2.5 bg-white rounded-xl border border-purple-100 text-center text-xs text-gray-500">
                  Sélectionnez une chanson pour voir ses écoutes et ses likes
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-purple-200/60 mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-purple-900">
              <span className="font-semibold">Total albums enregistrés :</span>
              <div className="flex items-center gap-2">
                <span className="font-extrabold font-mono text-xs text-purple-700 bg-white px-2.5 py-0.5 rounded-lg border border-purple-200">
                  {loadingAlbumListens ? '...' : `${totalAlbumListens.toLocaleString()} écoute${totalAlbumListens > 1 ? 's' : ''}`}
                </span>
                <span className="font-extrabold font-mono text-xs text-rose-700 bg-white px-2.5 py-0.5 rounded-lg border border-rose-200">
                  {loadingAlbumListens ? '...' : `${totalAlbumLikes.toLocaleString()} like${totalAlbumLikes > 1 ? 's' : ''}`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* CARD 3: Écoutes & Likes par chanson (Albums enregistrés uniquement) & Historique /songEcouter/* */}
        <div className="bg-white dark:bg-[#111827] p-4 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-600 text-white text-[11px] font-bold shadow-xs">
                <History size={12} />
                <span>Écoutes &amp; Likes par chanson (Albums enregistrés)</span>
              </span>
              <span className="text-[11px] font-bold text-indigo-800 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                Total : {loadingAlbumListens ? '...' : `${totalAlbumListens} écoute${totalAlbumListens > 1 ? 's' : ''}`}
              </span>
              <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                {loadingAlbumListens ? '...' : `${totalAlbumLikes} like${totalAlbumLikes > 1 ? 's' : ''}`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {showEndpoints && (
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                  <span className="text-purple-700 bg-purple-50 px-2 py-0.5 rounded-lg border border-purple-200">
                    GET /stats/nbrTotalEcoute/{'{trackingIdSong}'}
                  </span>
                  <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200">
                    GET /stats/nbrLikeForOneSong/{'{songTrackingId}'}
                  </span>
                  <span className="text-blue-700 bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-200">
                    GET /songEcouter/search/{'{title}'}
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={loadAlbumListenStats}
                disabled={loadingAlbumListens}
                className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold flex items-center gap-1 border border-indigo-200 transition cursor-pointer"
              >
                <RefreshCw size={11} className={loadingAlbumListens ? 'animate-spin' : ''} />
                <span>Actualiser les compteurs</span>
              </button>
            </div>
          </div>

          {/* Tableau récapitulatif : Nombre d'écoutes et de likes de chaque chanson des albums enregistrés */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden bg-gray-50 dark:bg-gray-900/40">
            <div className="px-3 py-2 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between text-xs font-semibold text-gray-700 dark:text-gray-200">
              <span>Nombre d&apos;écoutes et de likes par chanson (albums enregistrés uniquement)</span>
              <span className="text-[11px] font-mono text-indigo-600">
                {registeredAlbumSongs.length} titre{registeredAlbumSongs.length > 1 ? 's' : ''} • {albums.length} album{albums.length > 1 ? 's' : ''}
              </span>
            </div>

            {loadingAlbumListens && albumListenItems.length === 0 ? (
              <div className="p-4 text-center text-xs text-gray-500 flex items-center justify-center gap-2">
                <RefreshCw size={14} className="animate-spin text-indigo-600" />
                <span>Calcul des écoutes et des likes pour les chansons des albums enregistrés...</span>
              </div>
            ) : albumListenItems.length === 0 ? (
              <div className="p-4 text-center text-xs text-gray-500">
                Aucune chanson rattachée à un album enregistré.
              </div>
            ) : (
              <div className="max-h-64 overflow-y-auto divide-y divide-gray-200/70 dark:divide-gray-800">
                {albumListenItems.map(({ song, album, playCount, likeCount }) => (
                  <div
                    key={song.trackingIdSong}
                    className="px-3 py-2 bg-white dark:bg-[#111827] hover:bg-indigo-50/40 dark:hover:bg-gray-800/60 flex items-center justify-between gap-3 text-xs transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <img
                        src={album.imageAlbum || song.imageAlbum}
                        alt={album.titreAlbum}
                        className="w-9 h-9 rounded-lg object-cover border border-gray-200 shrink-0"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            '/assets/aistudio/titan-t_5e7aeea7.png';
                        }}
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-gray-900 dark:text-white truncate">{song.titre}</p>
                        <p className="text-[11px] text-gray-500 truncate">
                          Album : <span className="font-semibold text-gray-700 dark:text-gray-300">{album.titreAlbum}</span> • {song.artiste}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`px-2 py-1 rounded-lg font-mono text-[11px] font-bold border flex items-center gap-1 ${
                          playCount > 0
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-gray-100 text-gray-600 border-gray-200'
                        }`}
                      >
                        <Headphones size={11} />
                        <span>{playCount} écoute{playCount > 1 ? 's' : ''}</span>
                      </span>
                      <span
                        className={`px-2 py-1 rounded-lg font-mono text-[11px] font-bold border flex items-center gap-1 ${
                          likeCount > 0
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-gray-100 text-gray-600 border-gray-200'
                        }`}
                      >
                        <Heart size={11} fill={likeCount > 0 ? 'currentColor' : 'none'} />
                        <span>{likeCount} like{likeCount > 1 ? 's' : ''}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handlePlayAlbumSong(song)}
                        className="p-1.5 rounded-lg bg-[#FF8A00] hover:bg-[#e07b00] text-white transition cursor-pointer"
                        title={`Écouter "${song.titre}"`}
                      >
                        <Play size={12} fill="white" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Search listens by song title */}
            <div className="space-y-2.5 p-3 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-800">
              <p className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                Rechercher l&apos;historique par titre (albums enregistrés) :
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSearchListens();
                }}
                className="flex gap-2"
              >
                <div className="relative flex-1">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={listenSearchTitle}
                    onChange={(e) => setListenSearchTitle(e.target.value)}
                    placeholder="Ex: Coup-de-coeur, Bicarbonate..."
                    className="w-full pl-8 pr-2.5 py-1.5 bg-white dark:bg-gray-800 rounded-xl border border-indigo-200 dark:border-gray-700 text-xs text-gray-900 dark:text-white outline-none focus:border-indigo-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loadingListenSearch || !listenSearchTitle.trim()}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs shrink-0"
                >
                  {loadingListenSearch ? <RefreshCw size={12} className="animate-spin" /> : <Search size={12} />}
                  <span>Rechercher</span>
                </button>
              </form>

              {registeredAlbumSongs.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-gray-500">Suggestions :</span>
                  {registeredAlbumSongs.slice(0, 3).map((s) => (
                    <button
                      key={s.trackingIdSong}
                      type="button"
                      onClick={() => handleSearchListens(s.titre)}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-indigo-400 hover:text-indigo-600 transition truncate max-w-[140px] cursor-pointer"
                    >
                      {s.titre}
                    </button>
                  ))}
                </div>
              )}

              {hasSearchedListens && (
                <div className="max-h-40 overflow-y-auto space-y-1.5 pt-1">
                  {listenSearchResults.length === 0 ? (
                    <div className="p-2.5 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 text-center text-[11px] text-gray-500">
                      Aucune écoute enregistrée pour « {listenSearchTitle} » dans les albums enregistrés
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
                          className="p-2 bg-white dark:bg-gray-800 rounded-xl border border-indigo-100 dark:border-gray-700 flex items-center justify-between gap-2 text-[11px]"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-gray-900 dark:text-white truncate">
                              {matchedSong ? `${matchedSong.titre} (${matchedSong.albumTitle})` : `Chanson ${rec.songTrackingId.slice(0, 8)}...`}
                            </p>
                            <p className="text-[10px] text-gray-500 truncate">
                              Auditeur : {matchedUser ? matchedUser.alias || `${matchedUser.firstName} ${matchedUser.lastName}` : rec.userTrackingId}
                            </p>
                            {showEndpoints && (
                              <p className="text-[9px] font-mono text-gray-400 truncate">
                                ID: {rec.trackingId}
                              </p>
                            )}
                          </div>
                          <span className="text-[10px] font-mono text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 rounded-md shrink-0">
                            {formattedDate}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Register a listen event */}
            <div className="space-y-2.5 p-3 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-800 flex flex-col justify-between">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                  Enregistrer une écoute (chanson d&apos;album enregistré) :
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-gray-500 font-medium block mb-1">
                      Utilisateur / Client
                    </label>
                    <select
                      value={selectedUserForListen}
                      onChange={(e) => setSelectedUserForListen(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-gray-800 rounded-xl border border-indigo-200 dark:border-gray-700 text-xs text-gray-900 dark:text-white outline-none focus:border-indigo-500"
                    >
                      {validListenUsers.map((a) => (
                        <option key={a.trackingId} value={a.trackingId}>
                          {a.alias || `${a.firstName} ${a.lastName}`} ({a.role || 'USER'})
                        </option>
                      ))}
                      {!validListenUsers.some((a) => a.trackingId === '11111111-1111-1111-1111-111111111111') && (
                        <option value="11111111-1111-1111-1111-111111111111">
                          Client Test Swagger (11111111...)
                        </option>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-500 font-medium block mb-1">
                      Morceau (album enregistré)
                    </label>
                    <select
                      value={selectedSongForPlays}
                      onChange={(e) => setSelectedSongForPlays(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-gray-800 rounded-xl border border-indigo-200 dark:border-gray-700 text-xs text-gray-900 dark:text-white outline-none focus:border-indigo-500"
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
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-[10px] text-gray-500">
                  La lecture dans le lecteur audio enregistre aussi automatiquement l&apos;écoute.
                </p>
                <button
                  type="button"
                  onClick={handleRegisterListenManual}
                  disabled={registeringListen || registeredAlbumSongs.length === 0}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs shrink-0"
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
                  className={`p-2 rounded-xl text-[11px] font-medium border ${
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

        {/* ======================================================== */}
        {/* SECTION: CATALOGUE COMPLET DES MORCEAUX (GRILLE 6 COLONNES & 2 LIGNES) */}
        {/* ======================================================== */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-[#6B4EFF] flex items-center justify-center">
                <Music size={14} />
              </div>
              <h3 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Catalogue complet ({songs.length} morceaux)
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] text-gray-500 dark:text-gray-400 hidden sm:inline">
                Page {dashboardSongsPage} / {totalDashboardPages} (2 lignes / page)
              </span>
              <button
                onClick={() => onNavigate('manage_songs')}
                className="text-xs text-[#FF8A00] hover:text-orange-600 font-bold flex items-center gap-1 transition cursor-pointer"
              >
                <span>Gérer les morceaux</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {songs.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-[#111827] rounded-2xl border border-gray-150 dark:border-gray-800">
              <Music className="mx-auto text-gray-300 dark:text-gray-600 mb-2" size={28} />
              <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">Aucun morceau dans le catalogue</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                {paginatedDashboardSongs.map((song) => (
                  <div
                    key={song.trackingIdSong}
                    className="bg-white dark:bg-[#111827] p-3 rounded-2xl border border-gray-150 dark:border-gray-800 shadow-xs hover:border-orange-300 dark:hover:border-orange-500/40 hover:shadow-md transition text-left group relative flex flex-col justify-between"
                  >
                    {/* Top Bar (Genre/Catégorie à gauche, icône colorée à droite comme dans le screenshot) */}
                    <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 text-xs font-medium mb-2">
                      <span className="truncate max-w-[85px] text-[11px] font-semibold text-gray-600 dark:text-gray-300">
                        {song.nomCategorie || song.genre || 'Morceau'}
                      </span>
                      <div className="w-6 h-6 rounded-lg bg-purple-50 dark:bg-purple-950/40 flex items-center justify-center text-[#6B4EFF] shrink-0 group-hover:scale-110 transition-transform">
                        <Music size={12} />
                      </div>
                    </div>

                    {/* Artwork & Play button */}
                    <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#FFFFFF] dark:bg-gray-900 mb-2 group/thumb shadow-2xs border border-gray-100 dark:border-gray-800">
                      <img
                        src={song.imageAlbum || '/assets/aistudio/titan-t_5e7aeea7.png'}
                        alt={song.titre}
                        className={`w-full h-full group-hover/thumb:scale-105 transition-transform duration-300 ${
                          !song.imageAlbum || song.imageAlbum.includes('titan-t')
                            ? 'object-contain p-3 bg-[#FFFFFF]'
                            : 'object-cover'
                        }`}
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          img.src = '/assets/aistudio/titan-t_5e7aeea7.png';
                          img.className = 'w-full h-full object-contain p-3 bg-[#FFFFFF] group-hover/thumb:scale-105 transition-transform duration-300';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => onPlaySong && onPlaySong(song)}
                        className="absolute inset-0 bg-black/40 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 flex items-center justify-center transition cursor-pointer"
                        title="Écouter"
                      >
                        <div className="w-10 h-10 rounded-full bg-[#FF8A00] text-white flex items-center justify-center shadow-lg transform group-hover:scale-110 transition">
                          <Play size={18} fill="white" className="ml-0.5" />
                        </div>
                      </button>
                      <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-mono text-white/90">
                        {song.duree || '3:20'}
                      </span>
                    </div>

                    {/* Main Title & Artist */}
                    <div className="min-w-0">
                      <h4
                        className="text-xs font-bold text-gray-900 dark:text-white truncate group-hover:text-[#FF8A00] transition"
                        title={song.titre}
                      >
                        {song.titre}
                      </h4>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                        {song.artiste}
                      </p>
                    </div>

                    {/* Bottom Metatag: écoutes & likes */}
                    <div className="mt-2.5 pt-2 border-t border-gray-100 dark:border-gray-800/80 flex items-center justify-between gap-1">
                      <div className="flex items-center gap-2 min-w-0 truncate">
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 truncate">
                          <TrendingUp size={11} className="shrink-0 text-emerald-500" />
                          <span>{(song.plays || 0).toLocaleString()}</span>
                        </span>
                        <span className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-0.5 shrink-0">
                          <Heart size={10} className="text-rose-500" fill={(song.likes || 0) > 0 ? 'currentColor' : 'none'} />
                          <span>{(song.likes || 0).toLocaleString()}</span>
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onPlaySong && onPlaySong(song)}
                        className="p-1 rounded-lg text-gray-400 hover:text-[#FF8A00] hover:bg-orange-50 dark:hover:bg-orange-950/30 transition cursor-pointer shrink-0"
                        title="Lire"
                      >
                        <Play size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination Controls après 2 lignes */}
              {totalDashboardPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-white dark:bg-[#111827] rounded-xl border border-gray-150 dark:border-gray-800 text-xs">
                  <span className="text-gray-500 dark:text-gray-400 text-[11px]">
                    Affichage de {(dashboardSongsPage - 1) * songsPerPage + 1} à{' '}
                    {Math.min(dashboardSongsPage * songsPerPage, songs.length)} sur {songs.length} morceaux
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDashboardSongsPage((p) => Math.max(1, p - 1))}
                      disabled={dashboardSongsPage === 1}
                      className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-[11px] font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 transition flex items-center gap-1 cursor-pointer"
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
                          className={`w-6 h-6 rounded-lg text-[11px] font-bold transition cursor-pointer flex items-center justify-center ${
                            dashboardSongsPage === pNum
                              ? 'bg-[#FF8A00] text-white shadow-xs'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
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
                      className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-[11px] font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>Suivant</span>
                      <ChevronRight size={12} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* SWAGGER ENDPOINTS COMPLETE GUIDE CHIPS (Hidden by default for simplicity!) */}
        {showEndpoints && (
          <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-xs space-y-2 animate-in fade-in duration-150">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-gray-800 flex items-center gap-1.5">
                <CheckCircle size={14} className="text-emerald-600" />
                <span>Endpoints Swagger Opérationnels</span>
              </span>
              <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-semibold border border-emerald-200">
                Mode Développeur
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <button
                onClick={() => onNavigate('manage_songs')}
                className="p-2 rounded-xl bg-gray-50 hover:bg-orange-50 border border-gray-200 hover:border-orange-300 transition text-left cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-orange-600 font-mono">PUT</span>
                  <ChevronRight size={12} className="text-gray-400 group-hover:text-orange-600" />
                </div>
                <p className="font-mono text-gray-800 font-semibold mt-0.5 truncate">/song/update</p>
                <p className="text-[10px] text-gray-500 mt-0.5 truncate">Modifier titre, audio, album...</p>
              </button>

              <button
                onClick={() => onNavigate('manage_songs')}
                className="p-2 rounded-xl bg-gray-50 hover:bg-blue-50 border border-gray-200 hover:border-blue-300 transition text-left cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-600 font-mono">PUT</span>
                  <ChevronRight size={12} className="text-gray-400 group-hover:text-blue-600" />
                </div>
                <p className="font-mono text-gray-800 font-semibold mt-0.5 truncate">/song/updateAudio</p>
                <p className="text-[10px] text-gray-500 mt-0.5 truncate">MinIO multipart audio</p>
              </button>

              <button
                onClick={() => onNavigate('manage_albums')}
                className="p-2 rounded-xl bg-gray-50 hover:bg-teal-50 border border-gray-200 hover:border-teal-300 transition text-left cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-teal-600 font-mono">PUT</span>
                  <ChevronRight size={12} className="text-gray-400 group-hover:text-teal-600" />
                </div>
                <p className="font-mono text-gray-800 font-semibold mt-0.5 truncate">/albums/update</p>
                <p className="text-[10px] text-gray-500 mt-0.5 truncate">Titre, artiste & pochette</p>
              </button>

              <button
                onClick={() => onNavigate('manage_albums')}
                className="p-2 rounded-xl bg-gray-50 hover:bg-teal-50 border border-gray-200 hover:border-teal-300 transition text-left cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-teal-600 font-mono">PUT</span>
                  <ChevronRight size={12} className="text-gray-400 group-hover:text-teal-600" />
                </div>
                <p className="font-mono text-gray-800 font-semibold mt-0.5 truncate">/albums/updateImage</p>
                <p className="text-[10px] text-gray-500 mt-0.5 truncate">MinIO multipart image</p>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* SECTION: ARTISTES DU LABEL ENREGISTRÉS */}
      {/* ======================================================== */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Users size={16} className="text-[#FF8A00]" />
            <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
              Artistes Enregistrés ({artists.length})
            </h3>
            {showEndpoints && (
              <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                GET /user/allArtist
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate('register_artist')}
              className="px-2.5 py-1 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#FF8A00] font-semibold text-xs transition flex items-center gap-1 cursor-pointer"
            >
              <UserCheck size={13} />
              <span>+ Nouvel Artiste</span>
            </button>
            <button
              onClick={() => onNavigate('manage_artists')}
              className="text-xs text-gray-500 hover:text-black font-medium transition flex items-center gap-1 cursor-pointer"
            >
              <span>Annuaire complet</span>
              <ChevronRight size={13} />
            </button>
          </div>
        </div>

        {/* Grille des cartes artistes */}
        {artists.length === 0 ? (
          <div className="bg-white p-6 rounded-2xl border border-dashed border-gray-200 text-center space-y-2">
            <UserCheck size={28} className="text-gray-300 mx-auto" />
            <p className="text-sm font-semibold text-gray-700">Aucun artiste enregistré pour le moment</p>
            <p className="text-xs text-gray-400">Inscrivez vos artistes pour leur rattacher leurs albums et leurs chansons.</p>
            <button
              onClick={() => onNavigate('register_artist')}
              className="mt-2 px-3 py-1.5 rounded-xl bg-[#FF8A00] text-white text-xs font-semibold hover:bg-orange-600 transition cursor-pointer"
            >
              + Inscrire un premier artiste
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {artists.map((artist) => (
              <div
                key={artist.trackingId || artist.alias}
                className="bg-white p-3.5 rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md transition flex flex-col justify-between group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#FF8A00] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
                    {artist.alias ? artist.alias.charAt(0).toUpperCase() : (artist.firstName ? artist.firstName.charAt(0).toUpperCase() : 'A')}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className="text-sm font-bold text-gray-900 truncate">
                        {artist.alias || `${artist.firstName} ${artist.lastName}`}
                      </h4>
                      <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200 shrink-0">
                        Actif
                      </span>
                    </div>
                    {(artist.firstName || artist.lastName) && (
                      <p className="text-xs text-gray-500 truncate">
                        {artist.firstName} {artist.lastName}
                      </p>
                    )}
                    <p className="text-[11px] text-gray-400 truncate mt-0.5">
                      {artist.email || artist.phone || 'Pas de coordonnées'}
                    </p>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1 text-[11px] font-mono text-gray-600 bg-gray-50 px-2 py-0.5 rounded-md" title="Code d'accès">
                    <KeyRound size={11} className="text-[#FF8A00]" />
                    <span className="truncate max-w-[110px]">{artist.connectionCode || 'ART-KEY'}</span>
                  </div>
                  <button
                    onClick={() => onNavigate('add_album')}
                    className="text-xs text-[#00BFA6] hover:text-teal-700 font-semibold flex items-center gap-1 transition cursor-pointer"
                    title="Créer un album rattaché à cet artiste"
                  >
                    <Disc size={12} />
                    <span>Créer album</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 1: Ajouter du contenu */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider px-1">
          Ajouter du contenu
        </h3>

        {/* Card 0: Créer un artiste */}
        <div
          onClick={() => onNavigate('register_artist')}
          className="bg-white p-4 rounded-2xl border-2 border-orange-100 shadow-sm hover:shadow-md hover:border-orange-300 transition-all duration-200 cursor-pointer flex items-center justify-between group active:scale-[0.99]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#FF8A00]/10 flex items-center justify-center shrink-0 group-hover:bg-[#FF8A00]/20 transition">
              <UserCheck className="text-[#FF8A00]" size={24} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="text-[15px] font-semibold text-gray-900 group-hover:text-[#FF8A00] transition">
                  Enregistrer un nouvel artiste
                </h4>
                {showEndpoints && (
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-orange-100 text-[#FF8A00]">
                    /user/registerArtist
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Nom, alias, coordonnées et génération automatique du code de connexion
              </p>
            </div>
          </div>
          <ChevronRight className="text-gray-400 group-hover:text-gray-600 group-hover:translate-x-0.5 transition shrink-0" size={18} />
        </div>

        {/* Card 1: Créer un album */}
        <div
          onClick={() => onNavigate('add_album')}
          className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex items-center justify-between group active:scale-[0.99]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#00BFA6]/10 flex items-center justify-center shrink-0 group-hover:bg-[#00BFA6]/15 transition">
              <Disc className="text-[#00BFA6]" size={24} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="text-[15px] font-semibold text-gray-900 group-hover:text-[#00BFA6] transition">
                  Créer un album
                </h4>
                {showEndpoints && (
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-teal-50 text-[#00BFA6]">
                    /albums/create
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Titre, rattachement à un artiste et pochette officielle
              </p>
            </div>
          </div>
          <ChevronRight className="text-gray-400 group-hover:text-gray-600 group-hover:translate-x-0.5 transition shrink-0" size={18} />
        </div>

        {/* Card 1.5: Créer une catégorie */}
        <div
          onClick={() => onNavigate('manage_categories')}
          className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex items-center justify-between group active:scale-[0.99]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0 group-hover:bg-amber-500/15 transition">
              <Tag className="text-amber-600" size={24} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="text-[15px] font-semibold text-gray-900 group-hover:text-amber-600 transition">
                  Créer une catégorie ou genre
                </h4>
                {showEndpoints && (
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                    /categorie/create
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Classification des morceaux par genre, ambiance ou thématique
              </p>
            </div>
          </div>
          <ChevronRight className="text-gray-400 group-hover:text-gray-600 group-hover:translate-x-0.5 transition shrink-0" size={18} />
        </div>

        {/* Card 2: Ajouter une chanson */}
        <div
          onClick={() => onNavigate('add_song')}
          className="bg-white p-4 rounded-2xl border-2 border-orange-200 shadow-sm hover:shadow-md hover:border-orange-300 transition-all duration-200 cursor-pointer flex items-center justify-between group active:scale-[0.99]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#6B4EFF]/10 flex items-center justify-center shrink-0 group-hover:bg-[#6B4EFF]/20 transition">
              <Music className="text-[#6B4EFF]" size={24} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="text-[15px] font-semibold text-gray-900 group-hover:text-[#6B4EFF] transition">
                  Ajouter un morceau de musique
                </h4>
                {showEndpoints && (
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-orange-100 text-orange-800">
                    /song/create
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Titre, audio, choix de l&apos;album et attribution de la catégorie
              </p>
            </div>
          </div>
          <ChevronRight className="text-gray-400 group-hover:text-gray-600 group-hover:translate-x-0.5 transition shrink-0" size={18} />
        </div>

        {/* Card 3: Créer une playlist */}
        <div
          onClick={() => onNavigate('add_playlist')}
          className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex items-center justify-between group active:scale-[0.99]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#FF6B6B]/10 flex items-center justify-center shrink-0 group-hover:bg-[#FF6B6B]/15 transition">
              <ListPlus className="text-[#FF6B6B]" size={24} />
            </div>
            <div className="min-w-0">
              <h4 className="text-[15px] font-semibold text-gray-900 group-hover:text-[#FF6B6B] transition">
                Créer une playlist
              </h4>
              <p className="text-xs text-gray-500 mt-0.5">Titre, visibilité (publique/privée) et sélection des titres</p>
            </div>
          </div>
          <ChevronRight className="text-gray-400 group-hover:text-gray-600 group-hover:translate-x-0.5 transition shrink-0" size={18} />
        </div>
      </div>

      {/* Section 2: Communication */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider px-1">
          Communication & Notifications
        </h3>

        {/* Card 4: Envoyer une notification */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div
            onClick={() => onNavigate('notification')}
            className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex items-center justify-between group active:scale-[0.99]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[#FF8A00]/10 flex items-center justify-center shrink-0 group-hover:bg-[#FF8A00]/15 transition">
                <BellRing className="text-[#FF8A00]" size={24} />
              </div>
              <div className="min-w-0">
                <h4 className="text-[15px] font-semibold text-gray-900 group-hover:text-[#FF8A00] transition truncate">
                  Diffuser une annonce aux abonnés
                </h4>
                <p className="text-xs text-gray-500 mt-0.5">Notification instantanée pour une sortie de titre ou d&apos;album</p>
              </div>
            </div>
            <ChevronRight className="text-gray-400 group-hover:text-gray-600 group-hover:translate-x-0.5 transition shrink-0" size={18} />
          </div>

          <div
            onClick={() => onNavigate('news')}
            className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex items-center justify-between group active:scale-[0.99]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-blue-600/10 flex items-center justify-center shrink-0 group-hover:bg-blue-600/15 transition">
                <Newspaper className="text-blue-600" size={24} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-[15px] font-semibold text-gray-900 group-hover:text-blue-600 transition truncate">
                    News · Bannière &amp; Accueil Mobile
                  </h4>
                  {showEndpoints && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                      /home/config
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-0.5">Modifier la bannière vedette et l&apos;image Get Started (Flutter)</p>
              </div>
            </div>
            <ChevronRight className="text-gray-400 group-hover:text-gray-600 group-hover:translate-x-0.5 transition shrink-0" size={18} />
          </div>
        </div>
      </div>

      {/* Section 2.5: Gestion des accès Premium VIP / Gratuit (Nouveau / Ancien) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
              Monétisation & Règles d&apos;Accès (1er Gratuit 🆓 • Reste VIP 🔒)
            </h3>
            <span className="text-[10px] bg-orange-100 text-[#FF8A00] font-bold px-2 py-0.5 rounded-full">
              Nouveau
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div
            onClick={() => onNavigate('album_access_manager')}
            className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex items-center justify-between group active:scale-[0.99]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-teal-500/10 text-teal-600 flex items-center justify-center shrink-0 group-hover:bg-teal-500/20 transition text-xl">
                🎵
              </div>
              <div className="min-w-0">
                <h4 className="text-[15px] font-semibold text-gray-900 group-hover:text-teal-600 transition truncate">
                  Accès Albums (Gratuit & VIP)
                </h4>
                <p className="text-xs text-gray-500 mt-0.5">
                  1er album gratuit par artiste • Verrouillage des suivants • Forcer / Reset
                </p>
              </div>
            </div>
            <ChevronRight className="text-gray-400 group-hover:text-gray-600 group-hover:translate-x-0.5 transition shrink-0" size={18} />
          </div>

          <div
            onClick={() => onNavigate('song_access_manager')}
            className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex items-center justify-between group active:scale-[0.99]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center shrink-0 group-hover:bg-indigo-500/20 transition text-xl">
                🎤
              </div>
              <div className="min-w-0">
                <h4 className="text-[15px] font-semibold text-gray-900 group-hover:text-indigo-600 transition truncate">
                  Accès Morceaux (Gratuit & VIP)
                </h4>
                <p className="text-xs text-gray-500 mt-0.5">
                  1er titre gratuit par artiste • Morceaux premium • Écoute directe
                </p>
              </div>
            </div>
            <ChevronRight className="text-gray-400 group-hover:text-gray-600 group-hover:translate-x-0.5 transition shrink-0" size={18} />
          </div>
        </div>
      </div>

      {/* Section 3: Gestion & Exploration */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider">
            Gestion du catalogue
          </h3>
          {showEndpoints && (
            <span className="text-[11px] text-orange-600 font-semibold bg-orange-50 px-2 py-0.5 rounded-full border border-orange-100 flex items-center gap-1">
              <Sparkles size={11} /> 15 endpoints connectés
            </span>
          )}
        </div>

        {/* Card: Catégories & Genres */}
        <div
          onClick={() => onNavigate('manage_categories')}
          className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex items-center justify-between group active:scale-[0.99]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0 group-hover:bg-amber-500/15 transition">
              <Tag className="text-amber-600" size={24} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="text-[15px] font-semibold text-gray-900 group-hover:text-amber-600 transition">
                  Catégories & Styles musicaux ({stats.categoriesCount || 4})
                </h4>
                {showEndpoints && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                    /categorie/getAll
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Consulter et organiser les genres musicaux disponibles
              </p>
            </div>
          </div>
          <ChevronRight className="text-gray-400 group-hover:text-gray-600 group-hover:translate-x-0.5 transition shrink-0" size={18} />
        </div>

        {/* Card 4.5: Annuaire des Artistes */}
        <div
          onClick={() => onNavigate('manage_artists')}
          className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex items-center justify-between group active:scale-[0.99]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-orange-500/10 flex items-center justify-center shrink-0 group-hover:bg-orange-500/15 transition">
              <Users className="text-[#FF8A00]" size={24} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="text-[15px] font-semibold text-gray-900 group-hover:text-[#FF8A00] transition">
                  Annuaire des Artistes & Accès ({stats.artistsCount !== undefined ? stats.artistsCount : artists.length})
                </h4>
                {showEndpoints && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-orange-50 text-[#FF8A00] border border-orange-200">
                    Swagger User
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Consulter les artistes inscrits, profils et codes de connexion
              </p>
            </div>
          </div>
          <ChevronRight className="text-gray-400 group-hover:text-gray-600 group-hover:translate-x-0.5 transition shrink-0" size={18} />
        </div>

        {/* Card 4.8: Gérer les albums */}
        <div
          onClick={() => onNavigate('manage_albums')}
          className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex items-center justify-between group active:scale-[0.99]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-teal-500/10 flex items-center justify-center shrink-0 group-hover:bg-teal-500/15 transition">
              <Disc className="text-[#00BFA6]" size={24} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="text-[15px] font-semibold text-gray-900 group-hover:text-[#00BFA6] transition">
                  Albums & Discographies ({stats.albumsCount})
                </h4>
                {showEndpoints && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-teal-50 text-[#00BFA6]">
                    /albums/all
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Modifier les albums, changer la pochette ou supprimer un album
              </p>
            </div>
          </div>
          <ChevronRight className="text-gray-400 group-hover:text-gray-600 group-hover:translate-x-0.5 transition shrink-0" size={18} />
        </div>

        {/* Card 5: Gérer les chansons */}
        <div
          onClick={() => onNavigate('manage_songs')}
          className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex items-center justify-between group active:scale-[0.99]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center shrink-0 group-hover:bg-blue-500/15 transition">
              <Layers className="text-blue-600" size={24} />
            </div>
            <div className="min-w-0">
              <h4 className="text-[15px] font-semibold text-gray-900 group-hover:text-blue-600 transition">
                Catalogue des Chansons ({stats.songsCount})
              </h4>
              <p className="text-xs text-gray-500 mt-0.5">
                Écouter, modifier le titre, remplacer le fichier audio ou supprimer
              </p>
            </div>
          </div>
          <ChevronRight className="text-gray-400 group-hover:text-gray-600 group-hover:translate-x-0.5 transition shrink-0" size={18} />
        </div>

        {/* Card 6: Gérer les playlists */}
        <div
          onClick={() => onNavigate('manage_playlists')}
          className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex items-center justify-between group active:scale-[0.99]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center shrink-0 group-hover:bg-purple-500/15 transition">
              <ListPlus className="text-purple-600" size={24} />
            </div>
            <div className="min-w-0">
              <h4 className="text-[15px] font-semibold text-gray-900 group-hover:text-purple-600 transition">
                Gestion des Playlists ({stats.playlistsCount})
              </h4>
              <p className="text-xs text-gray-500 mt-0.5">
                Modifier la visibilité, ajouter et retirer des titres
              </p>
            </div>
          </div>
          <ChevronRight className="text-gray-400 group-hover:text-gray-600 group-hover:translate-x-0.5 transition shrink-0" size={18} />
        </div>

        {/* Card 7: Console API (Only visible in Developer mode) */}
        {showEndpoints && (
          <div
            onClick={() => onNavigate('api_console')}
            className="bg-white p-4 rounded-2xl border border-orange-100 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex items-center justify-between group active:scale-[0.99] animate-in fade-in"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[#FF8A00]/15 flex items-center justify-center shrink-0 group-hover:bg-[#FF8A00]/25 transition">
                <Terminal className="text-[#FF8A00]" size={24} />
              </div>
              <div className="min-w-0">
                <h4 className="text-[15px] font-semibold text-gray-900 group-hover:text-[#FF8A00] transition flex items-center gap-2">
                  Console API REST
                  <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-orange-100 text-[#FF8A00]">
                    Swagger Live
                  </span>
                </h4>
                <p className="text-xs text-gray-500 mt-0.5">
                  Exécuter & tester directement les requêtes HTTP
                </p>
              </div>
            </div>
            <ChevronRight className="text-gray-400 group-hover:text-gray-600 group-hover:translate-x-0.5 transition shrink-0" size={18} />
          </div>
        )}
      </div>
    </div>
  );
};
