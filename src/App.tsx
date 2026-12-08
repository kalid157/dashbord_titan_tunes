/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  RefreshCw,
  Radio,
  CheckCircle2,
  AlertCircle,
  Menu,
  Sun,
  Moon,
  LogOut,
  Plus,
} from 'lucide-react';
import { api } from './services/api';
import { approvalService } from './services/approvalService';
import { AdminUser, setUnauthorizedHandler, logoutAdmin } from './services/authSession';
import {
  Song,
  Playlist,
  Album,
  Artist,
  Category,
  AppNotification,
  DashboardStats,
  AdminRoute,
  BackendConfig,
  PendingSubmission,
} from './types';
import { Sidebar } from './components/Sidebar';
import { AdminDashboard } from './components/AdminDashboard';
import { ArtistDashboard } from './components/ArtistDashboard';
import { ApprovalsManagerPage } from './components/ApprovalsManagerPage';
import { AddSongPage } from './components/AddSongPage';
import { AddAlbumPage } from './components/AddAlbumPage';
import { AddPlaylistPage } from './components/AddPlaylistPage';
import { RegisterArtistPage } from './components/RegisterArtistPage';
import { ArtistsListPage } from './components/ArtistsListPage';
import { CategoriesManagerPage } from './components/CategoriesManagerPage';
import { SendNotificationPage } from './components/SendNotificationPage';
import { SongsManagerPage } from './components/SongsManagerPage';
import { PlaylistsManagerPage } from './components/PlaylistsManagerPage';
import { AlbumsManagerPage } from './components/AlbumsManagerPage';
import { ApiConsolePage } from './components/ApiConsolePage';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { SwaggerConnectModal } from './components/SwaggerConnectModal';
import { SwaggerViewerPage } from './components/SwaggerViewerPage';
import { AlbumManager } from './pages/AlbumManager';
import { SongManager } from './pages/SongManager';
import { NewsPage } from './components/NewsPage';
import { LoginPortalPage } from './components/LoginPortalPage';

const ARTIST_ALLOWED_ROUTES: AdminRoute[] = [
  'dashboard',
  'manage_artists',
  'manage_albums',
  'manage_songs',
  'manage_categories',
  'add_album',
  'add_song',
];

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [currentRoute, setCurrentRoute] = useState<AdminRoute>('dashboard');
  const [routeHistory, setRouteHistory] = useState<AdminRoute[]>(['dashboard']);
  const [showEndpoints, setShowEndpoints] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Dark / Light Theme State
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('titan_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('titan_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Data states
  const [songs, setSongs] = useState<Song[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedArtistForAlbum, setSelectedArtistForAlbum] = useState<string | undefined>(undefined);
  const [selectedAlbumForSong, setSelectedAlbumForSong] = useState<string | undefined>(undefined);
  const [selectedCategoryForSong, setSelectedCategoryForSong] = useState<string | undefined>(undefined);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [pendingSubmissions, setPendingSubmissions] = useState<PendingSubmission[]>([]);
  const [artistFollowersCount, setArtistFollowersCount] = useState<number>(0);
  const [totalEcouteAll, setTotalEcouteAll] = useState<number>(0);
  const [artistSpecificSongs, setArtistSpecificSongs] = useState<Song[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    songsCount: 0,
    playlistsCount: 0,
    albumsCount: 0,
    artistsCount: 0,
    categoriesCount: 0,
    notificationsCount: 0,
    totalPlays: 0,
    totalEcouteAll: 0,
    pendingApprovalsCount: 0,
  });

  const isArtist = adminUser?.role === 'ARTIST';
  const artistTrackingId = adminUser?.artistTrackingId || '';

  // Swagger Backend state (Directly active by default for Render)
  const [backendConfig, setBackendConfig] = useState<BackendConfig>({
    targetUrl: 'https://titan-tune-backend-kd.onrender.com',
    swaggerUrl: 'https://titan-tune-backend-kd.onrender.com/swagger-ui/index.html',
    isConnected: true,
    mode: 'proxy_with_fallback',
  });
  const [isSwaggerModalOpen, setIsSwaggerModalOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isMobileFrame, setIsMobileFrame] = useState(false);
  const [currentPlayingSong, setCurrentPlayingSong] = useState<Song | null>(null);
  const lastRegisteredSongRef = useRef<string | null>(null);

  const handlePlaySong = useCallback(
    (song: Song) => {
      setCurrentPlayingSong(song);
      const songId = song.trackingIdSong || song.trackingId;
      const belongsToRegisteredAlbum = albums.some((alb) => {
        const albId = alb.trackingId || alb.trackingIdAlbum;
        const matchesAlbumId = Boolean(song.albumTrackingId && albId && song.albumTrackingId === albId);
        const inAlbumSongs = (alb.songs || []).some(
          (as) => (as.trackingIdSong || as.trackingId) === songId
        );
        return matchesAlbumId || inAlbumSongs;
      });
      if (
        songId &&
        !songId.startsWith('preview_') &&
        belongsToRegisteredAlbum &&
        lastRegisteredSongRef.current !== songId
      ) {
        lastRegisteredSongRef.current = songId;
        const userTrackingId =
          artists.find((a) => a.role === 'CLIENT')?.trackingId ||
          artists.find((a) => a.trackingId && a.trackingId !== '3fa85f64-5717-4562-b3fc-2c963f66afa6')?.trackingId ||
          '11111111-1111-1111-1111-111111111111';
        api.registerSongListen(userTrackingId, songId).catch(() => {});
      }
    },
    [artists, albums]
  );
  const [toastMessage, setToastMessage] = useState<{
    text: string;
    type?: 'success' | 'error' | 'info';
  } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const loadAllData = useCallback(async () => {
    const currentIsArtist = adminUser?.role === 'ARTIST';
    const currentArtistId = adminUser?.artistTrackingId || '';

    try {
      const results = await Promise.allSettled([
        api.getAllSongs(),
        api.getAllPlaylists(),
        api.getAllAlbums(),
        api.getAllArtists(),
        api.getAllCategories(),
        api.getAllNotifications(),
        api.getStats(),
        api.getBackendStatus(),
        api.getTotalEcouteAll(),
        approvalService.listSubmissions(currentIsArtist ? currentArtistId : undefined),
        currentIsArtist && currentArtistId
          ? api.getArtistFollowersCount(currentArtistId)
          : Promise.resolve(0),
      ]);

      const songsData = results[0].status === 'fulfilled' ? results[0].value : [];
      const playlistsData = results[1].status === 'fulfilled' ? results[1].value : [];
      const albumsData = results[2].status === 'fulfilled' ? results[2].value : [];
      const artistsData = results[3].status === 'fulfilled' ? results[3].value : [];
      const categoriesData = results[4].status === 'fulfilled' ? results[4].value : [];
      const notifsData = results[5].status === 'fulfilled' ? results[5].value : [];
      const statsData = results[6].status === 'fulfilled' ? results[6].value : null;
      const bStatus = results[7].status === 'fulfilled' ? results[7].value : null;
      const globalListens = results[8].status === 'fulfilled' ? results[8].value : 0;
      const submissionsData = results[9].status === 'fulfilled' ? results[9].value : [];
      const followersVal = results[10].status === 'fulfilled' ? results[10].value : 0;

      // Enrich albums with their songs based on albumTrackingId
      const enrichedAlbums = albumsData.map((album) => {
        const albumId = album.trackingId || album.trackingIdAlbum;
        const matchedSongs = songsData.filter(
          (s) =>
            s.albumTrackingId &&
            (s.albumTrackingId === albumId ||
              s.albumTrackingId === album.trackingId ||
              s.albumTrackingId === album.trackingIdAlbum)
        );
        return {
          ...album,
          songs: matchedSongs.length > 0 ? matchedSongs : album.songs || [],
        };
      });

      // Compute real listen & like stats for songs belonging to registered albums
      let computedTotalPlays = statsData?.totalPlays ?? 0;
      let computedMostLiked = statsData?.mostLikedSong;
      let enrichedSongs = songsData;
      try {
        const albumListenStats = await api.getAlbumSongsListenStats(enrichedAlbums, songsData);
        computedTotalPlays = albumListenStats.totalListens;
        if (albumListenStats.items.length > 0) {
          const topLiked = albumListenStats.items.reduce(
            (best, cur) => (cur.likeCount > best.likeCount ? cur : best),
            albumListenStats.items[0]
          );
          computedMostLiked = {
            titre: topLiked.song.titre,
            total_liked: topLiked.likeCount,
          };
        }
        const statsBySongId = new Map<string, { playCount: number; likeCount: number }>();
        albumListenStats.items.forEach((item) => {
          const sid = item.song.trackingIdSong || item.song.trackingId;
          if (sid) {
            statsBySongId.set(sid, { playCount: item.playCount, likeCount: item.likeCount });
          }
        });
        enrichedSongs = songsData.map((s) => {
          const sid = s.trackingIdSong || s.trackingId || '';
          const st = statsBySongId.get(sid);
          return st ? { ...s, plays: st.playCount, likes: st.likeCount } : s;
        });
      } catch {
        // ignore listen stats fallback error
      }

      if (currentIsArtist && currentArtistId) {
        try {
          const mySongsList = await api.getSongsByArtist(
            currentArtistId,
            enrichedSongs,
            enrichedAlbums
          );
          setArtistSpecificSongs(mySongsList);
        } catch {
          setArtistSpecificSongs([]);
        }
      } else {
        setArtistSpecificSongs([]);
      }

      if (results[0].status === 'fulfilled') setSongs(enrichedSongs);
      if (results[1].status === 'fulfilled') setPlaylists(playlistsData);
      if (results[2].status === 'fulfilled') setAlbums(enrichedAlbums);
      if (results[3].status === 'fulfilled') setArtists(artistsData);
      if (results[4].status === 'fulfilled') setCategories(categoriesData);
      if (results[5].status === 'fulfilled') setNotifications(notifsData);
      setPendingSubmissions(submissionsData);
      setTotalEcouteAll(globalListens || computedTotalPlays);
      if (currentIsArtist) {
        setArtistFollowersCount(followersVal);
      }

      if (bStatus) {
        setBackendConfig(bStatus);
      } else {
        api.getBackendStatus().then(setBackendConfig).catch(() => {});
      }

      const pendingApprovalsCount = submissionsData.filter((s) => s.status === 'PENDING').length;

      setStats({
        ...(statsData || {}),
        songsCount: enrichedSongs.length,
        playlistsCount: playlistsData.length,
        albumsCount: albumsData.length,
        artistsCount: artistsData.length,
        categoriesCount: categoriesData.length,
        notificationsCount: notifsData.length,
        totalPlays: computedTotalPlays,
        totalEcouteAll: globalListens || computedTotalPlays,
        pendingApprovalsCount,
        mostLikedSong: computedMostLiked,
      });
    } catch (err) {
      console.error('Erreur chargement données', err);
    } finally {
      setIsLoading(false);
    }
  }, [adminUser]);

  const resetWorkspaceState = useCallback(() => {
    setSongs([]);
    setPlaylists([]);
    setAlbums([]);
    setArtists([]);
    setCategories([]);
    setNotifications([]);
    setPendingSubmissions([]);
    setArtistFollowersCount(0);
    setTotalEcouteAll(0);
    setArtistSpecificSongs([]);
    setStats({
      songsCount: 0,
      playlistsCount: 0,
      albumsCount: 0,
      artistsCount: 0,
      categoriesCount: 0,
      notificationsCount: 0,
      totalPlays: 0,
      totalEcouteAll: 0,
      pendingApprovalsCount: 0,
    });
    setCurrentPlayingSong(null);
    lastRegisteredSongRef.current = null;
    setCurrentRoute('dashboard');
    setRouteHistory(['dashboard']);
  }, []);

  const handleLogout = useCallback(async () => {
    await logoutAdmin();
    setIsAuthenticated(false);
    setAdminUser(null);
    resetWorkspaceState();
  }, [resetWorkspaceState]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setIsAuthenticated(false);
      setAdminUser(null);
      resetWorkspaceState();
      setToastMessage({ text: 'Session expirée, veuillez vous reconnecter.', type: 'error' });
    });
  }, [resetWorkspaceState]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const saved = localStorage.getItem('backend_target_url');
    if (saved && (saved.includes('localhost:8081') || saved.includes('titan-tune-reset.onrender.com'))) {
      localStorage.setItem('backend_target_url', 'https://titan-tune-backend-kd.onrender.com');
    }
    setIsLoading(true);
    loadAllData();
  }, [isAuthenticated, loadAllData]);

  // Navigation handlers with role guard
  const navigateTo = (route: AdminRoute) => {
    if (isArtist && !ARTIST_ALLOWED_ROUTES.includes(route)) {
      showToast("Accès réservé à l'administrateur.", 'error');
      setCurrentRoute('dashboard');
      return;
    }
    setRouteHistory((prev) => [...prev, route]);
    setCurrentRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateBack = () => {
    if (routeHistory.length > 1) {
      const newHistory = [...routeHistory];
      newHistory.pop();
      const candidate = newHistory[newHistory.length - 1] || 'dashboard';
      const prevRoute =
        isArtist && !ARTIST_ALLOWED_ROUTES.includes(candidate) ? 'dashboard' : candidate;
      setRouteHistory(newHistory);
      setCurrentRoute(prevRoute);
    } else {
      setCurrentRoute('dashboard');
    }
  };

  // Content mutation listeners
  const handleSongAdded = (song: Song) => {
    setSongs((prev) => [song, ...prev]);
    showToast(`Chanson "${song.titre}" ajoutée`);
    loadAllData();
  };

  const handleAlbumAdded = (album: Album) => {
    setAlbums((prev) => [album, ...prev]);
    showToast(`Album "${album.titreAlbum}" créé`);
    loadAllData();
  };

  const handlePlaylistAdded = (playlist: Playlist) => {
    setPlaylists((prev) => [playlist, ...prev]);
    showToast(`Playlist "${playlist.titre}" créée`);
    loadAllData();
  };

  const handleNotificationSent = (notif: AppNotification) => {
    setNotifications((prev) => [notif, ...prev]);
    showToast('Notification diffusée aux abonnés');
    loadAllData();
  };

  const handleSongDeleted = (trackingIdSong: string) => {
    setSongs((prev) => prev.filter((s) => s.trackingIdSong !== trackingIdSong));
    showToast('Chanson supprimée avec succès');
    loadAllData();
  };

  const handleSongUpdated = (updated: Song) => {
    setSongs((prev) =>
      prev.map((s) => (s.trackingIdSong === updated.trackingIdSong ? updated : s))
    );
    showToast('Chanson mise à jour avec succès');
    loadAllData();
  };

  const handlePlaylistUpdated = (updated: Playlist) => {
    setPlaylists((prev) =>
      prev.map((p) => (p.trackingIdPlaylist === updated.trackingIdPlaylist ? updated : p))
    );
    showToast('Playlist mise à jour avec succès');
  };

  const handleArtistCreated = (artist: Artist) => {
    setArtists((prev) => [artist, ...prev]);
    showToast(`Artiste "${artist.alias}" créé ! Code: ${artist.connectionCode}`);
    loadAllData();
  };

  const handleAlbumDeleted = (trackingId: string) => {
    setAlbums((prev) => prev.filter((a) => a.trackingId !== trackingId && a.trackingIdAlbum !== trackingId));
    showToast('Album supprimé avec succès');
    loadAllData();
  };

  const artistProfile = useMemo(
    () => artists.find((a) => artistTrackingId && a.trackingId === artistTrackingId),
    [artists, artistTrackingId]
  );

  const artistAlbums = useMemo(() => {
    if (!isArtist) return albums;
    const aliasLower = (artistProfile?.alias || adminUser?.alias || '').toLowerCase();
    return albums.filter(
      (a) =>
        (artistTrackingId && a.artisteTrackingId === artistTrackingId) ||
        (aliasLower && a.nomArtiste?.toLowerCase() === aliasLower)
    );
  }, [isArtist, albums, artistTrackingId, artistProfile, adminUser]);

  const artistSongs = useMemo(() => {
    if (!isArtist) return songs;
    if (artistSpecificSongs.length > 0) return artistSpecificSongs;
    const albIds = new Set(artistAlbums.map((a) => a.trackingId || a.trackingIdAlbum));
    const aliasLower = (artistProfile?.alias || adminUser?.alias || '').toLowerCase();
    return songs.filter(
      (s) =>
        (s.albumTrackingId && albIds.has(s.albumTrackingId)) ||
        (aliasLower && s.artiste?.toLowerCase() === aliasLower)
    );
  }, [isArtist, songs, artistSpecificSongs, artistAlbums, artistProfile, adminUser]);

  const lockedArtist = useMemo(() => {
    if (!isArtist) return undefined;
    const name =
      artistProfile?.alias ||
      adminUser?.alias ||
      `${adminUser?.firstName || ''} ${adminUser?.lastName || ''}`.trim() ||
      adminUser?.login ||
      'Artiste';
    return {
      trackingId: artistTrackingId,
      name,
      email: artistProfile?.email || adminUser?.email,
    };
  }, [isArtist, artistProfile, adminUser, artistTrackingId]);

  const pendingApprovalsCount = useMemo(
    () => pendingSubmissions.filter((s) => s.status === 'PENDING').length,
    [pendingSubmissions]
  );

  const totalRegisteredArtists = useMemo(
    () => artists.filter((a) => a.role !== 'CLIENT').length,
    [artists]
  );

  const handleSubmissionCreated = (sub: PendingSubmission) => {
    setPendingSubmissions((prev) => [sub, ...prev]);
    showToast("Demande envoyée pour approbation par l'administrateur", 'info');
  };

  const sidebarStats: DashboardStats = isArtist
    ? {
        ...stats,
        songsCount: artistSongs.length,
        albumsCount: artistAlbums.length,
        artistsCount: totalRegisteredArtists,
        categoriesCount: categories.length,
      }
    : stats;

  // Render current view
  const renderCurrentPage = () => {
    const effectiveRoute: AdminRoute =
      isArtist && !ARTIST_ALLOWED_ROUTES.includes(currentRoute) ? 'dashboard' : currentRoute;

    switch (effectiveRoute) {
      case 'approvals':
        return (
          <ApprovalsManagerPage
            onBack={navigateBack}
            submissions={pendingSubmissions}
            adminLogin={adminUser?.login || 'super'}
            onRefresh={loadAllData}
            onPlaySong={handlePlaySong}
          />
        );
      case 'register_artist':
        return (
          <RegisterArtistPage
            onBack={navigateBack}
            onArtistCreated={handleArtistCreated}
            onNavigateToCreateAlbum={(tid) => {
              setSelectedArtistForAlbum(tid);
              navigateTo('add_album');
            }}
            onNavigateToArtistsList={() => navigateTo('manage_artists')}
            backendConfig={backendConfig}
          />
        );
      case 'manage_artists':
        return (
          <ArtistsListPage
            onBack={navigateBack}
            artists={artists}
            onRefreshArtists={loadAllData}
            onNavigateToRegisterArtist={() => navigateTo('register_artist')}
            onNavigateToCreateAlbumWithArtist={(tid) => {
              setSelectedArtistForAlbum(tid);
              navigateTo('add_album');
            }}
            showEndpoints={!isArtist && showEndpoints}
            isArtistView={isArtist}
            currentArtistTrackingId={artistTrackingId}
            followersCount={artistFollowersCount}
          />
        );
      case 'add_song':
        return (
          <AddSongPage
            onBack={navigateBack}
            onSongAdded={handleSongAdded}
            onPlaySong={handlePlaySong}
            albums={isArtist ? artistAlbums : albums}
            categories={categories}
            initialAlbumTrackingId={selectedAlbumForSong}
            initialCategorieTrackingId={selectedCategoryForSong}
            onNavigateToAddAlbum={() => {
              setSelectedArtistForAlbum(isArtist ? artistTrackingId : undefined);
              navigateTo('add_album');
            }}
            onNavigateToCategories={() => navigateTo('manage_categories')}
            onRefreshCategories={loadAllData}
            backendConfig={backendConfig}
            showEndpoints={!isArtist && showEndpoints}
            isArtistMode={isArtist}
            lockedArtist={lockedArtist}
            onSubmissionCreated={handleSubmissionCreated}
          />
        );
      case 'manage_categories':
      case 'add_category':
        return (
          <CategoriesManagerPage
            onBack={navigateBack}
            categories={categories}
            onRefreshCategories={loadAllData}
            onNavigateAddSongWithCategory={(catId) => {
              setSelectedCategoryForSong(catId);
              navigateTo('add_song');
            }}
            backendConfig={backendConfig}
            showEndpoints={!isArtist && showEndpoints}
            isArtistMode={isArtist}
          />
        );
      case 'add_album':
        return (
          <AddAlbumPage
            onBack={navigateBack}
            onAlbumAdded={handleAlbumAdded}
            artists={artists}
            initialArtisteTrackingId={isArtist ? artistTrackingId : selectedArtistForAlbum}
            onNavigateToRegisterArtist={isArtist ? undefined : () => navigateTo('register_artist')}
            backendConfig={backendConfig}
            onOpenConnectModal={() => setIsSwaggerModalOpen(true)}
            showEndpoints={!isArtist && showEndpoints}
            isArtistMode={isArtist}
            lockedArtist={lockedArtist}
            onSubmissionCreated={handleSubmissionCreated}
          />
        );
      case 'add_playlist':
        return (
          <AddPlaylistPage
            onBack={navigateBack}
            onPlaylistAdded={handlePlaylistAdded}
            availableSongs={songs}
          />
        );
      case 'notification':
        return (
          <SendNotificationPage
            onBack={navigateBack}
            onNotificationSent={handleNotificationSent}
            recentNotifications={notifications}
          />
        );
      case 'manage_songs':
        return (
          <SongsManagerPage
            onBack={navigateBack}
            onNavigateAddSong={() => {
              setSelectedAlbumForSong(undefined);
              setSelectedCategoryForSong(undefined);
              navigateTo('add_song');
            }}
            onNavigateToAccessManager={isArtist ? undefined : () => navigateTo('song_access_manager')}
            songs={isArtist ? artistSongs : songs}
            albums={isArtist ? artistAlbums : albums}
            categories={categories}
            onPlaySong={handlePlaySong}
            onSongDeleted={handleSongDeleted}
            onSongUpdated={handleSongUpdated}
            showEndpoints={!isArtist && showEndpoints}
            isArtistMode={isArtist}
            pendingSubmissions={isArtist ? pendingSubmissions : undefined}
          />
        );
      case 'manage_playlists':
        return (
          <PlaylistsManagerPage
            onBack={navigateBack}
            onNavigateAddPlaylist={() => navigateTo('add_playlist')}
            playlists={playlists}
            availableSongs={songs}
            onPlaySong={handlePlaySong}
            onPlaylistUpdated={handlePlaylistUpdated}
            onPlaylistsReload={loadAllData}
          />
        );
      case 'manage_albums':
        return (
          <AlbumsManagerPage
            onBack={navigateBack}
            onNavigateAddAlbum={() => {
              setSelectedArtistForAlbum(isArtist ? artistTrackingId : undefined);
              navigateTo('add_album');
            }}
            onNavigateToAccessManager={isArtist ? undefined : () => navigateTo('album_access_manager')}
            albums={isArtist ? artistAlbums : albums}
            songs={isArtist ? artistSongs : songs}
            artists={artists}
            onPlaySong={handlePlaySong}
            onAlbumDeleted={handleAlbumDeleted}
            onAlbumUpdated={(updated) => {
              setAlbums((prev) =>
                prev.map((a) =>
                  a.trackingId === updated.trackingId || a.trackingIdAlbum === updated.trackingIdAlbum
                    ? updated
                    : a
                )
              );
              showToast(`Album "${updated.titreAlbum}" mis à jour`);
              loadAllData();
            }}
            onNavigateAddSongToAlbum={(albId) => {
              setSelectedAlbumForSong(albId);
              navigateTo('add_song');
            }}
            showEndpoints={!isArtist && showEndpoints}
            isArtistMode={isArtist}
            pendingSubmissions={isArtist ? pendingSubmissions : undefined}
          />
        );
      case 'album_access_manager':
        return (
          <AlbumManager
            onBack={navigateBack}
            onRefreshGlobal={loadAllData}
          />
        );
      case 'song_access_manager':
        return (
          <SongManager
            onBack={navigateBack}
            onPlaySong={handlePlaySong}
            onRefreshGlobal={loadAllData}
          />
        );
      case 'api_console':
        return (
          <ApiConsolePage
            onBack={navigateBack}
            songs={songs}
            playlists={playlists}
            onDataMutated={loadAllData}
          />
        );
      case 'news':
        return (
          <NewsPage
            onBack={navigateBack}
            albums={albums}
            artists={artists}
            showEndpoints={showEndpoints}
            onSaved={(msg) => showToast(msg)}
          />
        );
      case 'swagger_view':
        return (
          <SwaggerViewerPage
            onBack={navigateBack}
            config={backendConfig}
            onOpenConnectModal={() => setIsSwaggerModalOpen(true)}
            onConfigUpdated={(cfg) => setBackendConfig(cfg)}
          />
        );
      case 'dashboard':
      default:
        if (isArtist && adminUser) {
          return (
            <ArtistDashboard
              artistUser={adminUser}
              artistProfile={artistProfile}
              totalArtistsCount={totalRegisteredArtists}
              followersCount={artistFollowersCount}
              totalEcouteAll={totalEcouteAll}
              myAlbums={artistAlbums}
              mySongs={artistSongs}
              categoriesCount={categories.length}
              submissions={pendingSubmissions}
              onNavigate={navigateTo}
              onPlaySong={handlePlaySong}
              onRefreshStats={loadAllData}
              showEndpoints={false}
            />
          );
        }
        return (
          <AdminDashboard
            onNavigate={navigateTo}
            stats={stats}
            backendConfig={backendConfig}
            onOpenSwaggerSettings={() => setIsSwaggerModalOpen(true)}
            songs={songs}
            albums={albums}
            artists={artists}
            onPlaySong={handlePlaySong}
            showEndpoints={showEndpoints}
            pendingApprovalsCount={pendingApprovalsCount}
          />
        );
    }
  };

  if (!isAuthenticated) {
    return (
      <LoginPortalPage
        theme={theme}
        onToggleTheme={toggleTheme}
        onLoginSuccess={(user) => {
          setAdminUser(user);
          setIsAuthenticated(true);
          setCurrentRoute('dashboard');
          setRouteHistory(['dashboard']);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-900 flex font-sans selection:bg-[#FF8A00]/20 selection:text-slate-900">
      {/* Left Sidebar Layout */}
      <Sidebar
        currentRoute={currentRoute}
        onNavigate={navigateTo}
        stats={sidebarStats}
        backendConfig={backendConfig}
        onOpenSwaggerSettings={() => setIsSwaggerModalOpen(true)}
        showEndpoints={!isArtist && showEndpoints}
        onToggleShowEndpoints={setShowEndpoints}
        isMobileFrame={isMobileFrame}
        onToggleMobileFrame={setIsMobileFrame}
        isMobileDrawerOpen={isMobileDrawerOpen}
        onCloseMobileDrawer={() => setIsMobileDrawerOpen(false)}
        theme={theme}
        onToggleTheme={toggleTheme}
        adminLogin={adminUser?.alias || adminUser?.login}
        userRole={adminUser?.role || 'ADMIN'}
        pendingApprovalsCount={pendingApprovalsCount}
        onLogout={handleLogout}
      />

      {/* Main Content Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Clean Top Header */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 md:px-6 h-14 flex items-center">
          <div className="flex items-center justify-between gap-4 w-full">
            {/* Mobile Drawer Trigger & Clean Breadcrumb */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setIsMobileDrawerOpen(true)}
                className="lg:hidden p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                title="Ouvrir le menu"
                aria-label="Ouvrir le menu"
              >
                <Menu size={19} />
              </button>

              <div className="flex items-center gap-2 min-w-0 text-sm">
                <span className="hidden sm:inline text-slate-400 font-medium whitespace-nowrap">
                  Titan Tunes
                </span>
                <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                  /
                </span>
                <h1 className="font-semibold text-slate-900 tracking-tight truncate">
                  {currentRoute === 'dashboard' ? 'Tableau de bord' :
                   currentRoute === 'approvals' ? 'Validations artistes' :
                   currentRoute === 'manage_songs' ? 'Catalogue des morceaux' :
                   currentRoute === 'manage_albums' ? 'Albums & discographies' :
                   currentRoute === 'manage_artists' ? (isArtist ? 'Mon profil artiste' : 'Artistes') :
                   currentRoute === 'manage_categories' ? 'Catégories & genres' :
                   currentRoute === 'manage_playlists' ? 'Playlists' :
                   currentRoute === 'notification' ? 'Diffusions' :
                   currentRoute === 'news' ? 'Actualités & accueil' :
                   currentRoute === 'album_access_manager' ? 'Accès albums' :
                   currentRoute === 'song_access_manager' ? 'Accès morceaux' :
                   currentRoute === 'add_song' ? (isArtist ? 'Soumettre un morceau' : 'Nouveau morceau') :
                   currentRoute === 'add_album' ? (isArtist ? 'Soumettre un album' : 'Nouvel album') :
                   currentRoute === 'add_playlist' ? 'Nouvelle playlist' :
                   currentRoute === 'register_artist' ? 'Nouvel artiste' :
                   currentRoute === 'api_console' ? 'Console API' : 'Documentation API'}
                </h1>
              </div>
            </div>

            {/* Restrained Header Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={toggleTheme}
                className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition flex items-center gap-1.5 cursor-pointer text-xs font-medium text-slate-700 whitespace-nowrap"
                title={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
              >
                {theme === 'dark' ? (
                  <Sun size={15} className="text-amber-500" />
                ) : (
                  <Moon size={15} className="text-slate-600" />
                )}
                <span className="hidden md:inline">{theme === 'dark' ? 'Clair' : 'Sombre'}</span>
              </button>

              <button
                onClick={loadAllData}
                className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition cursor-pointer"
                title="Actualiser le catalogue"
                aria-label="Actualiser le catalogue"
              >
                <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
              </button>

              <button
                onClick={() => navigateTo('add_song')}
                className="px-3.5 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#c2410c] text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
              >
                <Plus size={14} />
                <span>{isArtist ? 'Soumettre un titre' : 'Publier un titre'}</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-red-600 transition flex items-center gap-1.5 text-xs font-medium cursor-pointer whitespace-nowrap"
                title="Déconnexion"
              >
                <LogOut size={14} />
                <span className="hidden lg:inline">Quitter</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 w-full p-4 md:p-5 flex flex-col justify-start">
          {isMobileFrame ? (
            /* Phone Frame simulator */
            <div className="flex justify-center py-4">
              <div className="w-full max-w-[420px] bg-white rounded-[40px] shadow-2xl border-[10px] border-gray-900 overflow-hidden relative flex flex-col min-h-[720px] max-h-[880px]">
                {/* Dynamic Island / Speaker notch */}
                <div className="bg-gray-900 h-6 w-full flex items-center justify-center relative shrink-0">
                  <div className="w-24 h-4 bg-black rounded-full" />
                </div>

                {/* Status bar */}
                <div className="px-6 py-1 flex items-center justify-between text-[11px] font-semibold text-gray-600 shrink-0">
                  <span>09:41</span>
                  <div className="flex items-center gap-1.5">
                    <Radio size={10} className="text-emerald-500" />
                    <span>5G</span>
                    <div className="w-4 h-2 border border-gray-500 rounded-xs p-0.5">
                      <div className="w-full h-full bg-black rounded-2xs" />
                    </div>
                  </div>
                </div>

                {/* Phone Content viewport */}
                <div className="flex-1 overflow-y-auto p-4 bg-[#F8F9FA]">
                  {renderCurrentPage()}
                </div>

                {/* Home indicator bar */}
                <div className="bg-white py-1.5 flex justify-center shrink-0">
                  <div className="w-32 h-1 bg-gray-400 rounded-full" />
                </div>
              </div>
            </div>
          ) : (
            /* Standard Responsive Layout */
            <div className="w-full">{renderCurrentPage()}</div>
          )}
        </main>

        {/* Persistent Audio Player Bar avec enchaînement continu, aléatoire et boucle */}
        <AudioPlayerBar
          currentSong={currentPlayingSong}
          songs={songs}
          onSelectSong={handlePlaySong}
          onClose={() => {
            lastRegisteredSongRef.current = null;
            setCurrentPlayingSong(null);
          }}
        />
      </div>

      {/* Toast Floating Notification */}
      {toastMessage && (
        <div className="fixed top-18 right-4 z-50 animate-in slide-in-from-top-4 fade-in duration-200">
          <div
            className={`px-4 py-2.5 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-2 ${
              toastMessage.type === 'error'
                ? 'bg-red-50 text-red-800 border-red-200'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
            }`}
          >
            {toastMessage.type === 'error' ? (
              <AlertCircle size={16} className="text-red-600 shrink-0" />
            ) : (
              <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* Swagger Connect & Settings Modal */}
      <SwaggerConnectModal
        isOpen={isSwaggerModalOpen}
        onClose={() => setIsSwaggerModalOpen(false)}
        config={backendConfig}
        onConfigUpdated={(cfg) => setBackendConfig(cfg)}
        onRefreshData={loadAllData}
      />
    </div>
  );
}

