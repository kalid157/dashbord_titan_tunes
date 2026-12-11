import { Song, Playlist, Album, Artist, Category, AppNotification, DashboardStats, SongListenRecord, HomeConfig } from '../types';
import { authFetch, isStaticDeployment, DEFINITIVE_BACKEND_URL } from './authSession';

function sanitizeHttpErrorText(raw: string, status: number): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || /^<!doctype|^<html/i.test(trimmed)) {
    if (status === 403) {
      return 'Accès refusé par le serveur distant (HTTP 403).';
    }
    if (status === 401) {
      return 'Authentification requise (HTTP 401).';
    }
    if (status === 413) {
      return 'Fichier trop volumineux pour le serveur (HTTP 413).';
    }
    return `Erreur serveur (HTTP ${status})`;
  }
  return trimmed;
}

async function compressImageForUpload(file: File | Blob): Promise<File | Blob> {
  if (file.size <= 900 * 1024 || (file.type && !file.type.startsWith('image/'))) {
    return file;
  }
  try {
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
    if (!dataUrl) return file;

    const resizedBlob = await new Promise<Blob | null>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1200;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.86);
      };
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });

    if (resizedBlob && resizedBlob.size > 0 && resizedBlob.size < file.size) {
      const baseName = file instanceof File ? file.name.replace(/\.[^.]+$/, '') : 'album-cover';
      return new File([resizedBlob], `${baseName}.jpg`, { type: 'image/jpeg' });
    }
  } catch {
    // keep original file
  }
  return file;
}

export const api = {
  // ================= SONGS =================
  async getAllSongs(): Promise<Song[]> {
    try {
      // First try /song/getAll as specified by Swagger
      const res = await authFetch('/song/getAll');
      if (res.ok) {
        const data = await res.json();
        const rawSongs: any[] = Array.isArray(data) ? data : data.songs || [];
        return rawSongs.map((s) => ({
          ...s,
          trackingIdSong: s.trackingIdSong || s.trackingId || '',
          trackingId: s.trackingId || s.trackingIdSong || '',
          titre: s.titre || '',
          artiste: s.artiste || 'Artiste Inconnu',
          audio: s.audio || '',
          imageAlbum: s.imageAlbum || '/images/titan-t.png',
        }));
      }
    } catch {
      // Fallback
    }

    try {
      const res2 = await authFetch('/song/all');
      if (!res2.ok) throw new Error('Erreur lors du chargement des chansons');
      const data2 = await res2.json();
      const rawSongs: any[] = Array.isArray(data2) ? data2 : data2.songs || [];
      return rawSongs.map((s) => ({
        ...s,
        trackingIdSong: s.trackingIdSong || s.trackingId || '',
        trackingId: s.trackingId || s.trackingIdSong || '',
        titre: s.titre || '',
        artiste: s.artiste || 'Artiste Inconnu',
        audio: s.audio || '',
        imageAlbum: s.imageAlbum || '/images/titan-t.png',
      }));
    } catch {
      const res3 = await authFetch('/song/get/all');
      const data3 = await res3.json();
      return (data3.songs || []).map((s: any) => ({
        ...s,
        trackingIdSong: s.trackingIdSong || s.trackingId || '',
        trackingId: s.trackingId || s.trackingIdSong || '',
      }));
    }
  },

  async getSongsByAlbum(trackingIdAlbum: string): Promise<Song[]> {
    const cleanId = (trackingIdAlbum || '').trim();
    if (!cleanId) return [];
    try {
      const res = await authFetch(`/song/getByAlbum/${encodeURIComponent(cleanId)}`);
      if (res.ok) {
        const data = await res.json();
        const rawSongs: any[] = Array.isArray(data) ? data : data.songs || [];
        return rawSongs.map((s) => ({
          ...s,
          trackingIdSong: s.trackingIdSong || s.trackingId || '',
          trackingId: s.trackingId || s.trackingIdSong || '',
          titre: s.titre || '',
          artiste: s.artiste || 'Artiste Inconnu',
          audio: s.audio || '',
          imageAlbum:
            s.imageAlbum ||
            '/images/titan-t.png',
        }));
      }
    } catch {
      // Fallback
    }
    return [];
  },

  async getSongsByArtist(
    trackingIdArtiste: string,
    fallbackSongs?: Song[],
    fallbackAlbums?: Album[]
  ): Promise<Song[]> {
    const cleanId = (trackingIdArtiste || '').trim();
    if (!cleanId) return [];
    try {
      const res = await authFetch(`/song/getAllForOne/${encodeURIComponent(cleanId)}`, {
        headers: { accept: '*/*' },
      });
      if (res.ok) {
        const text = await res.text();
        if (text.trim()) {
          const data = JSON.parse(text);
          const rawSongs: any[] = Array.isArray(data) ? data : data.songs || [];
          if (rawSongs.length > 0) {
            return rawSongs.map((s) => ({
              ...s,
              trackingIdSong: s.trackingIdSong || s.trackingId || '',
              trackingId: s.trackingId || s.trackingIdSong || '',
              titre: s.titre || '',
              artiste: s.artiste || 'Artiste Inconnu',
              audio: s.audio || '',
              imageAlbum: s.imageAlbum || '/images/titan-t.png',
            }));
          }
        }
      }
    } catch {
      // fallback to album/song filter
    }

    if (fallbackSongs && fallbackAlbums) {
      const artistAlbumIds = new Set(
        fallbackAlbums
          .filter((a) => a.artisteTrackingId === cleanId)
          .flatMap((a) => [a.trackingId, a.trackingIdAlbum].filter(Boolean) as string[])
      );
      return fallbackSongs.filter(
        (s) =>
          (s.albumTrackingId && artistAlbumIds.has(s.albumTrackingId)) ||
          (s.albumId && artistAlbumIds.has(s.albumId))
      );
    }
    return [];
  },

  async getSong(trackingIdSong: string): Promise<Song> {
    const res = await authFetch(`/song/get/${trackingIdSong}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Chanson introuvable');
    return data.song;
  },

  // Swagger: POST /song/create
  // Payload: { titre: string, audio: string, albumTrackingId: uuid, categorieTrackingId: uuid }
  async createSong(payload: {
    titre: string;
    audio: string;
    albumTrackingId: string;
    categorieTrackingId: string;
    artiste?: string;
    imageAlbum?: string;
    genre?: string;
  }): Promise<{
    success: boolean;
    message: string;
    trackingId?: string;
    titre?: string;
    audio?: string;
    artiste?: string;
    song?: Song;
    origin?: 'swagger_real' | 'local_fallback';
  }> {
    const swaggerPayload = {
      titre: payload.titre.trim(),
      audio: payload.audio.trim(),
      albumTrackingId: payload.albumTrackingId.trim(),
      categorieTrackingId: payload.categorieTrackingId.trim(),
      // Backward compatibility fields
      artiste: payload.artiste || '',
      imageAlbum: payload.imageAlbum || '',
      genre: payload.genre || '',
    };

    const clientMode = localStorage.getItem('backend_client_mode') || 'proxy';
    const clientTarget = (localStorage.getItem('backend_target_url') || 'https://titan-tune-backend-kd.onrender.com').replace(/\/$/, '');

    // Browser direct call if configured
    if (clientMode === 'browser_direct') {
      try {
        const res = await authFetch(`${clientTarget}/song/create`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(swaggerPayload),
        });
        const data = await res.json();
        const isSuccess = res.ok && data.success !== false && (Boolean(data.trackingId) || data.success === true || !data.error);
        const resolvedTrackingId = data.trackingId || data.trackingIdSong || data.song?.trackingIdSong || 'sng_new';
        const resolvedTitre = data.titre || data.song?.titre || payload.titre;
        const resolvedAudio = data.audio || data.song?.audio || payload.audio;
        const resolvedArtiste = data.artiste || data.song?.artiste || payload.artiste || 'Artiste Inconnu';

        return {
          ...data,
          success: isSuccess,
          message: data.message || 'Morceau créé avec succès sur le backend Swagger',
          trackingId: resolvedTrackingId,
          titre: resolvedTitre,
          audio: resolvedAudio,
          artiste: resolvedArtiste,
          origin: 'swagger_real',
          song: data.song || {
            trackingIdSong: resolvedTrackingId,
            trackingId: resolvedTrackingId,
            titre: resolvedTitre,
            artiste: resolvedArtiste,
            audio: resolvedAudio,
            imageAlbum: payload.imageAlbum || '/images/titan-t.png',
          },
        };
      } catch (err: unknown) {
        console.warn('Browser direct call failed, falling back to proxy', err);
      }
    }

    // Default Proxy route
    const res = await authFetch('/song/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(swaggerPayload),
    });
    const isFallback = res.headers.get('X-Backend-Origin') === 'local-mock-fallback';
    const data = await res.json();
    const isSuccess = res.ok && data.success !== false && (Boolean(data.trackingId) || data.success === true || !data.error);
    const resolvedTrackingId = data.trackingId || data.trackingIdSong || data.song?.trackingIdSong || 'sng_new';
    const resolvedTitre = data.titre || data.song?.titre || payload.titre;
    const resolvedAudio = data.audio || data.song?.audio || payload.audio;
    const resolvedArtiste = data.artiste || data.song?.artiste || payload.artiste || 'Artiste Inconnu';

    return {
      ...data,
      success: isSuccess,
      message: data.message || 'Morceau créé avec succès sur le backend Swagger',
      trackingId: resolvedTrackingId,
      titre: resolvedTitre,
      audio: resolvedAudio,
      artiste: resolvedArtiste,
      origin: isFallback ? 'local_fallback' : 'swagger_real',
      song: data.song || {
        trackingIdSong: resolvedTrackingId,
        trackingId: resolvedTrackingId,
        titre: resolvedTitre,
        artiste: resolvedArtiste,
        audio: resolvedAudio,
        imageAlbum: payload.imageAlbum || '/images/titan-t.png',
      },
    };
  },

  async addSong(params: {
    titre: string;
    artiste: string;
    audio: string;
    imageAlbum: string;
    genre?: string;
    albumId?: string;
    duree?: string;
  }): Promise<{ success: boolean; message: string; song?: Song }> {
    const res = await authFetch('/song/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return res.json();
  },

  async uploadSong(formData: FormData): Promise<{ success: boolean; message: string; song?: Song }> {
    const res = await authFetch('/song/upload', {
      method: 'POST',
      body: formData,
    });
    return res.json();
  },

  async deleteSong(trackingIdSong: string): Promise<{ success: boolean; message: string }> {
    const cleanId = (trackingIdSong || '').trim();
    if (!cleanId) {
      return { success: false, message: 'Identifiant trackingIdSong manquant' };
    }

    const clientMode = localStorage.getItem('backend_client_mode') || 'proxy';
    const clientTarget = (localStorage.getItem('backend_target_url') || 'https://titan-tune-backend-kd.onrender.com').replace(/\/$/, '');

    const parseDeleteRes = async (res: Response, okMsg: string) => {
      const raw = await res.text();
      let data: any = {};
      if (raw.trim()) {
        try {
          data = JSON.parse(raw);
        } catch {
          data = { message: raw.trim() };
        }
      }
      if (res.ok) {
        return {
          ...data,
          success: data.success !== false,
          message: data.message || okMsg,
        };
      }
      return {
        success: false,
        message: data.message || data.error || `Erreur serveur (HTTP ${res.status})`,
      };
    };

    if (clientMode === 'browser_direct') {
      try {
        const res = await authFetch(`${clientTarget}/song/delete/${encodeURIComponent(cleanId)}`, {
          method: 'DELETE',
          headers: { accept: '*/*' },
        });
        return await parseDeleteRes(res, 'Chanson supprimée avec succès');
      } catch (err) {
        console.warn('Browser direct deleteSong failed, falling back to proxy', err);
      }
    }

    const res = await authFetch(`/song/delete/${encodeURIComponent(cleanId)}`, {
      method: 'DELETE',
      headers: { accept: '*/*' },
    });
    return await parseDeleteRes(res, 'Chanson supprimée avec succès');
  },

  async updateSong(
    trackingIdSong: string,
    payload: {
      titre: string;
      audio: string;
      albumTrackingId?: string;
      categorieTrackingId?: string;
      artiste?: string;
      imageAlbum?: string;
      genre?: string;
    }
  ): Promise<{ success: boolean; message: string; song?: Song }> {
    const swaggerPayload = {
      titre: payload.titre.trim(),
      audio: payload.audio.trim(),
      albumTrackingId: (payload.albumTrackingId || '').trim(),
      categorieTrackingId: (payload.categorieTrackingId || '').trim(),
      artiste: payload.artiste,
      imageAlbum: payload.imageAlbum,
      genre: payload.genre,
    };
    const res = await authFetch(`/song/update/${trackingIdSong}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(swaggerPayload),
    });
    return res.json();
  },

  async updateAudio(
    trackingIdSong: string,
    payload: { audio?: string; file?: File | Blob }
  ): Promise<{ success: boolean; message: string; song?: Song }> {
    if (payload.file) {
      const formData = new FormData();
      formData.append('audio', payload.file);
      formData.append('audioFile', payload.file);
      const res = await authFetch(`/song/updateAudio/${trackingIdSong}`, {
        method: 'PUT',
        body: formData,
      });
      return res.json();
    } else {
      const res = await authFetch(`/song/updateAudio/${trackingIdSong}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audio: payload.audio }),
      });
      return res.json();
    }
  },

  // ================= PLAYLISTS =================
  async getAllPlaylists(): Promise<Playlist[]> {
    try {
      const res = await authFetch('/playlist/all', { headers: { accept: '*/*' } });
      if (!res.ok) return [];
      const text = await res.text();
      if (!text.trim()) return [];
      const data = JSON.parse(text);
      const rawList: any[] = Array.isArray(data) ? data : data.playlists || [];
      return rawList.map((p) => {
        const id = p.trackingIdPlaylist || p.trackingId || p.id || '';
        const songIds = Array.isArray(p.songIds) ? p.songIds.map(String) : undefined;
        const songsList: Song[] = Array.isArray(p.songs) ? p.songs : [];
        return {
          trackingIdPlaylist: id,
          titre: p.titre || p.title || 'Playlist sans titre',
          imageAlbum: p.imageAlbum || p.imageUrl || p.image || '/images/titan-t.png',
          clientTrackingId: p.clientTrackingId || '',
          visibilite: p.visibilite !== undefined ? Boolean(p.visibilite) : true,
          songIds,
          songs: songsList,
          createdAt: p.createdAt,
        };
      });
    } catch {
      return [];
    }
  },

  async getPlaylistSongs(playlistId: string): Promise<Song[]> {
    const cleanId = (playlistId || '').trim();
    if (!cleanId) return [];
    try {
      const res = await authFetch(`/playlist/allSongForOne/${encodeURIComponent(cleanId)}`, {
        headers: { accept: '*/*' },
      });
      if (res.ok) {
        const text = await res.text();
        if (text.trim()) {
          const data = JSON.parse(text);
          const rawSongs: any[] = Array.isArray(data) ? data : data.songs || [];
          return rawSongs.map((s) => ({
            ...s,
            trackingIdSong: s.trackingIdSong || s.trackingId || '',
            trackingId: s.trackingId || s.trackingIdSong || '',
            titre: s.titre || '',
            artiste: s.artiste || 'Artiste Inconnu',
            audio: s.audio || '',
            imageAlbum: s.imageAlbum || '/images/titan-t.png',
          }));
        }
      }
    } catch {
      // ignore
    }
    return [];
  },

  async deletePlaylist(playlistId: string): Promise<{ success: boolean; message: string }> {
    const cleanId = (playlistId || '').trim();
    if (!cleanId) {
      return { success: false, message: 'Identifiant de playlist manquant' };
    }
    try {
      const res = await authFetch(`/playlist/delete/${encodeURIComponent(cleanId)}`, {
        method: 'DELETE',
        headers: { accept: '*/*' },
      });
      const text = await res.text();
      let data: any = {};
      if (text.trim()) {
        try {
          data = JSON.parse(text);
        } catch {
          data = { message: text.trim() };
        }
      }
      if (res.ok) {
        return {
          success: data.success !== false,
          message: data.message || 'Playlist supprimée avec succès',
        };
      }
      return {
        success: false,
        message: data.message || `Erreur serveur (HTTP ${res.status})`,
      };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Erreur réseau',
      };
    }
  },

  async getPlaylistsForClient(trackingIdClient: string): Promise<Playlist[]> {
    const res = await authFetch(`/playlist/allForOne/${trackingIdClient}`);
    const data = await res.json();
    const rawList: any[] = Array.isArray(data) ? data : data.playlists || [];
    return rawList.map((p) => ({
      trackingIdPlaylist: p.trackingIdPlaylist || p.trackingId || '',
      titre: p.titre || p.title || 'Playlist sans titre',
      imageAlbum: p.imageAlbum || p.imageUrl || p.image || '/images/titan-t.png',
      clientTrackingId: p.clientTrackingId || trackingIdClient,
      visibilite: p.visibilite !== undefined ? Boolean(p.visibilite) : true,
      songIds: Array.isArray(p.songIds) ? p.songIds.map(String) : undefined,
      songs: Array.isArray(p.songs) ? p.songs : [],
      createdAt: p.createdAt,
    }));
  },

  async getPlaylist(trackingId: string): Promise<Playlist> {
    const res = await authFetch(`/playlist/get/${trackingId}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Playlist introuvable');
    return data.playlist || data;
  },

  async createPlaylist(
    trackingIdClient: string,
    payload: {
      titre: string;
      imageAlbum?: string;
      visibilite?: boolean;
      songIds?: string[];
    }
  ): Promise<{ success: boolean; message: string; playlist?: Playlist }> {
    const res = await authFetch(`/playlist/create/${trackingIdClient}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async changeVisibilite(
    trackingIdPlaylist: string,
    visibilite?: boolean
  ): Promise<{ success: boolean; message: string; visibilite: boolean; playlist?: Playlist }> {
    const res = await authFetch(`/playlist/changeVisibilite/${trackingIdPlaylist}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(visibilite !== undefined ? { visibilite } : {}),
    });
    return res.json();
  },

  async addSongToPlaylist(
    trackingIdPlaylist: string,
    trackingIdSong: string
  ): Promise<{ success: boolean; message: string; playlist?: Playlist }> {
    const res = await authFetch('/playlist/addSong', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trackingIdPlaylist, trackingIdSong }),
    });
    return res.json();
  },

  async removeSongFromPlaylist(
    trackingIdPlaylist: string,
    trackingIdSong: string
  ): Promise<{ success: boolean; message: string; playlist?: Playlist }> {
    const res = await authFetch(`/playlist/removeSongForPlaylist/${trackingIdPlaylist}/${trackingIdSong}`, {
      method: 'DELETE',
    });
    return res.json();
  },

  async getAllPlaylistsForSong(trackingIdSong: string): Promise<Playlist[]> {
    const res = await authFetch(`/playlist/getAllSongForPlaylist/${trackingIdSong}`);
    const data = await res.json();
    const rawList: any[] = Array.isArray(data) ? data : data.playlists || [];
    return rawList.map((p) => ({
      trackingIdPlaylist: p.trackingIdPlaylist || p.trackingId || '',
      titre: p.titre || p.title || 'Playlist',
      imageAlbum: p.imageAlbum || p.imageUrl || '/images/titan-t.png',
      clientTrackingId: p.clientTrackingId || '',
      visibilite: p.visibilite !== undefined ? Boolean(p.visibilite) : true,
      songIds: Array.isArray(p.songIds) ? p.songIds.map(String) : undefined,
      songs: Array.isArray(p.songs) ? p.songs : [],
      createdAt: p.createdAt,
    }));
  },

  async updatePlaylist(
    trackingIdClient: string,
    trackingIdPlaylist: string,
    payload: {
      titre?: string;
      imageAlbum?: string;
      visibilite?: boolean;
    }
  ): Promise<{ success: boolean; message: string; playlist?: Playlist }> {
    const res = await authFetch(`/playlist/update/${trackingIdClient}/${trackingIdPlaylist}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  // ================= ALBUMS =================
  async getAllAlbums(): Promise<Album[]> {
    const applyStaticCoverOverrides = (albumsList: Album[]): Album[] => {
      if (!isStaticDeployment()) return albumsList;
      try {
        const raw = localStorage.getItem('titan_album_image_overrides');
        if (!raw) return albumsList;
        const overrides = JSON.parse(raw) as Record<string, string>;
        if (!overrides || typeof overrides !== 'object') return albumsList;
        return albumsList.map((a) => {
          const tid = a.trackingId || a.trackingIdAlbum || '';
          const overrideImg = tid ? overrides[tid] : undefined;
          return overrideImg ? { ...a, imageAlbum: overrideImg } : a;
        });
      } catch {
        return albumsList;
      }
    };

    try {
      const res = await authFetch('/albums/all');
      if (res.ok) {
        const data = await res.json();
        const rawList: any[] = Array.isArray(data) ? data : data.albums || [];
        return applyStaticCoverOverrides(
          rawList.map((a: any) => ({
            ...a,
            trackingIdAlbum: a.trackingIdAlbum || a.trackingId || '',
            trackingId: a.trackingId || a.trackingIdAlbum || '',
            titreAlbum: a.titreAlbum || '',
            nomArtiste: a.nomArtiste || '',
            imageAlbum: a.imageAlbum || '/images/titan-t.png',
            songs: a.songs || [],
          }))
        );
      }
    } catch {
      // try fallback endpoint
    }

    try {
      const res2 = await authFetch('/album/all');
      const data2 = await res2.json();
      const rawList2: any[] = Array.isArray(data2) ? data2 : data2.albums || [];
      return applyStaticCoverOverrides(
        rawList2.map((a: any) => ({
          ...a,
          trackingIdAlbum: a.trackingIdAlbum || a.trackingId || '',
          trackingId: a.trackingId || a.trackingIdAlbum || '',
          titreAlbum: a.titreAlbum || '',
          nomArtiste: a.nomArtiste || '',
          imageAlbum: a.imageAlbum || '/images/titan-t.png',
          songs: a.songs || [],
        }))
      );
    } catch {
      return [];
    }
  },

  async createAlbum(payload: {
    titreAlbum: string;
    artisteTrackingId: string;
    imageAlbum: string;
    nomArtiste?: string;
    genre?: string;
    annee?: number;
  }): Promise<{
    success: boolean;
    message: string;
    trackingId?: string;
    album?: Album;
    origin?: 'swagger_real' | 'local_fallback';
    errorDetails?: string;
  }> {
    // Exact Swagger Schema:
    // { "titreAlbum": "...", "artisteTrackingId": "...", "imageAlbum": "..." }
    const swaggerPayload = {
      titreAlbum: payload.titreAlbum.trim(),
      artisteTrackingId: payload.artisteTrackingId.trim(),
      imageAlbum: payload.imageAlbum.trim(),
      // Backward compatibility aliases
      nomArtiste: payload.nomArtiste || '',
      artist: payload.nomArtiste || '',
      title: payload.titreAlbum.trim(),
      genre: payload.genre || 'Afrobeats',
      annee: payload.annee || 2026,
    };

    const clientMode = localStorage.getItem('backend_client_mode') || 'proxy';
    const clientTarget = (localStorage.getItem('backend_target_url') || 'https://titan-tune-backend-kd.onrender.com').replace(/\/$/, '');

    const normalizeAlbumResponse = (data: any, isFallback: boolean): {
      success: boolean;
      message: string;
      trackingId: string;
      album: Album;
      origin: 'swagger_real' | 'local_fallback';
    } => {
      const albumTrackingId =
        data.trackingId ||
        data.trackingIdAlbum ||
        (data.album && (data.album.trackingId || data.album.trackingIdAlbum)) ||
        '';

      const resolvedAlbum: Album = {
        trackingIdAlbum: albumTrackingId,
        trackingId: albumTrackingId,
        titreAlbum: data.titreAlbum || (data.album && data.album.titreAlbum) || payload.titreAlbum,
        nomArtiste: data.nomArtiste || (data.album && data.album.nomArtiste) || payload.nomArtiste || 'Artiste',
        imageAlbum: data.imageAlbum || (data.album && data.album.imageAlbum) || payload.imageAlbum,
        artisteTrackingId: data.artisteTrackingId || (data.album && data.album.artisteTrackingId) || payload.artisteTrackingId,
        genre: data.genre || (data.album && data.album.genre) || payload.genre || 'Afrobeats',
        annee: data.annee || (data.album && data.album.annee) || payload.annee || new Date().getFullYear(),
        songs: data.songs || (data.album && data.album.songs) || [],
        createdAt: data.createdAt || (data.album && data.album.createdAt) || new Date().toISOString(),
      };

      return {
        success: true,
        message: data.message || 'Album créé avec succès sur le backend Swagger',
        trackingId: albumTrackingId,
        album: resolvedAlbum,
        origin: isFallback ? 'local_fallback' : 'swagger_real',
      };
    };

    // If client requested Direct Browser mode:
    if (clientMode === 'browser_direct') {
      try {
        const res = await authFetch(`${clientTarget}/albums/create`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(swaggerPayload),
        });
        if (res.ok) {
          const data = await res.json();
          return normalizeAlbumResponse(data, false);
        }
      } catch (err: unknown) {
        // Fallback to /album/create
        try {
          const res2 = await authFetch(`${clientTarget}/album/create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(swaggerPayload),
          });
          if (res2.ok) {
            const data2 = await res2.json();
            return normalizeAlbumResponse(data2, false);
          }
        } catch {
          return {
            success: false,
            message: `Échec d'appel direct vers ${clientTarget}. Vérifiez le tunnel HTTPS ou l'accès CORS.`,
            errorDetails: err instanceof Error ? err.message : String(err),
          };
        }
      }
    }

    // Default: Via Express Proxy (trying /albums/create then /album/create)
    try {
      const res = await authFetch('/albums/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(swaggerPayload),
      });

      const isFallback = res.headers.get('X-Backend-Origin') === 'local-mock-fallback';
      if (res.ok) {
        const data = await res.json();
        return normalizeAlbumResponse(data, isFallback);
      } else {
        const errText = await res.text();
        let errJson: any = {};
        try {
          errJson = JSON.parse(errText);
        } catch {
          errJson = { message: errText };
        }
        return {
          success: false,
          message: errJson.message || `Erreur serveur (HTTP ${res.status})`,
        };
      }
    } catch {
      // Try /album/create fallback
      try {
        const res2 = await authFetch('/album/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(swaggerPayload),
        });
        if (res2.ok) {
          const data2 = await res2.json();
          return normalizeAlbumResponse(data2, true);
        }
      } catch (fallbackErr) {
        return {
          success: false,
          message: fallbackErr instanceof Error ? fallbackErr.message : 'Erreur réseau',
        };
      }
      return {
        success: false,
        message: "Erreur lors de la création de l'album",
      };
    }
  },

  async deleteAlbum(trackingId: string): Promise<{ success: boolean; message: string }> {
    const cleanId = (trackingId || '').trim();
    if (!cleanId) {
      return { success: false, message: 'Identifiant trackingId manquant' };
    }

    const clientMode = localStorage.getItem('backend_client_mode') || 'proxy';
    const clientTarget = (localStorage.getItem('backend_target_url') || 'https://titan-tune-backend-kd.onrender.com').replace(/\/$/, '');

    const parseDeleteRes = async (res: Response, okMsg: string) => {
      const raw = await res.text();
      let data: any = {};
      if (raw.trim()) {
        try {
          data = JSON.parse(raw);
        } catch {
          data = { message: sanitizeHttpErrorText(raw, res.status) };
        }
      }
      if (res.ok) {
        return {
          ...data,
          success: data.success !== false,
          message: data.message || okMsg,
        };
      }
      return {
        success: false,
        message: data.message || data.error || sanitizeHttpErrorText(raw, res.status),
      };
    };

    if (!isStaticDeployment()) {
      const res = await authFetch(`/api/albums/${encodeURIComponent(cleanId)}/delete`, {
        method: 'POST',
        headers: { accept: 'application/json' },
      });
      return await parseDeleteRes(res, 'Album supprimé avec succès');
    }

    if (clientMode === 'browser_direct') {
      try {
        const res = await authFetch(`${clientTarget}/albums/delete/${encodeURIComponent(cleanId)}`, {
          method: 'DELETE',
          headers: { accept: '*/*' },
        });
        return await parseDeleteRes(res, 'Album supprimé avec succès');
      } catch (err) {
        console.warn('Browser direct deleteAlbum failed, falling back to proxy', err);
      }
    }

    try {
      const res = await authFetch(`/albums/delete/${encodeURIComponent(cleanId)}`, {
        method: 'DELETE',
        headers: { accept: '*/*' },
      });
      return await parseDeleteRes(res, 'Album supprimé avec succès');
    } catch {
      const res = await authFetch(`/album/delete/${encodeURIComponent(cleanId)}`, {
        method: 'DELETE',
        headers: { accept: '*/*' },
      });
      return await parseDeleteRes(res, 'Album supprimé avec succès');
    }
  },

  // Swagger: PUT /albums/update/{trackingId}
  // Schema: { "titreAlbum": "string", "artisteTrackingId": "uuid", "imageAlbum": "string" }
  async updateAlbum(
    trackingId: string,
    payload: {
      titreAlbum: string;
      artisteTrackingId: string;
      imageAlbum: string;
      nomArtiste?: string;
      genre?: string;
      annee?: number;
    }
  ): Promise<{ success: boolean; message: string; trackingId?: string; album?: Album }> {
    const swaggerPayload = {
      titreAlbum: payload.titreAlbum.trim(),
      artisteTrackingId: payload.artisteTrackingId.trim(),
      imageAlbum: payload.imageAlbum.trim(),
      nomArtiste: payload.nomArtiste,
      genre: payload.genre,
      annee: payload.annee,
    };

    const parseSafe = async (res: Response) => {
      const raw = await res.text();
      let data: any = {};
      if (raw.trim()) {
        try {
          data = JSON.parse(raw);
        } catch {
          data = { message: sanitizeHttpErrorText(raw, res.status) };
        }
      }
      if (res.ok) {
        return {
          ...data,
          success: data.success !== false,
          message: data.message || 'Album mis à jour avec succès',
        };
      }
      return {
        success: false,
        message: data.message || sanitizeHttpErrorText(raw, res.status),
      };
    };

    if (!isStaticDeployment()) {
      const res = await authFetch(`/api/albums/${encodeURIComponent(trackingId)}/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(swaggerPayload),
      });
      return await parseSafe(res);
    }

    try {
      const res = await authFetch(`/albums/update/${encodeURIComponent(trackingId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(swaggerPayload),
      });
      return await parseSafe(res);
    } catch {
      const res2 = await authFetch(`/album/update/${encodeURIComponent(trackingId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(swaggerPayload),
      });
      return await parseSafe(res2);
    }
  },

  // Swagger: PUT /albums/updateImage/{trackingId}
  // Multipart form-data with parameter "image"
  // Response: { "trackingId": "uuid", "titreAlbum": "string", "nomArtiste": "string", "imageAlbum": "string" }
  async updateAlbumImage(
    trackingId: string,
    payload: { image?: string; file?: File | Blob }
  ): Promise<{
    success: boolean;
    localOverride?: boolean;
    message?: string;
    trackingId?: string;
    titreAlbum?: string;
    nomArtiste?: string;
    imageAlbum?: string;
  }> {
    const cleanId = (trackingId || '').trim();
    if (!cleanId) {
      return { success: false, message: "Identifiant de l'album manquant." };
    }

    const saveStaticImageOverride = async (): Promise<string | null> => {
      let storedValue = (payload.image || '').trim();
      if (payload.file) {
        storedValue = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = typeof reader.result === 'string' ? reader.result : '';
            if (!dataUrl) {
              resolve('');
              return;
            }
            const img = new Image();
            img.onload = () => {
              const maxDim = 512;
              const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
              const canvas = document.createElement('canvas');
              canvas.width = Math.max(1, Math.round(img.width * scale));
              canvas.height = Math.max(1, Math.round(img.height * scale));
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', 0.85));
              } else {
                resolve(dataUrl);
              }
            };
            img.onerror = () => resolve(dataUrl);
            img.src = dataUrl;
          };
          reader.onerror = () => resolve('');
          reader.readAsDataURL(payload.file as Blob);
        });
      }
      if (!storedValue) return null;
      try {
        const raw = localStorage.getItem('titan_album_image_overrides');
        const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
        map[cleanId] = storedValue;
        localStorage.setItem('titan_album_image_overrides', JSON.stringify(map));
        return storedValue;
      } catch {
        return storedValue;
      }
    };

    const parseImageResponse = async (res: Response) => {
      const raw = await res.text();
      let data: any = {};
      if (raw.trim()) {
        try {
          data = JSON.parse(raw);
        } catch {
          data = { message: sanitizeHttpErrorText(raw, res.status) };
        }
      }

      if (res.ok) {
        return {
          ...data,
          success: data.success !== false,
          trackingId: data.trackingId || cleanId,
          imageAlbum: data.imageAlbum || payload.image,
          message: data.message || "Image de l'album mise à jour avec succès",
        };
      }

      return {
        success: false,
        status: res.status,
        message: data.message || data.error || sanitizeHttpErrorText(raw, res.status),
      };
    };

    try {
      const uploadBlob: File | Blob | undefined = payload.file
        ? await compressImageForUpload(payload.file)
        : undefined;

      const trimmedUrl = (payload.image || '').trim();

      let res: Response;
      if (!isStaticDeployment()) {
        // Always use POST /api/albums/:id/cover on Express so upstream proxies never reject PUT requests
        if (uploadBlob) {
          const formData = new FormData();
          const fileName = uploadBlob instanceof File ? uploadBlob.name : 'album-cover.jpg';
          formData.append('image', uploadBlob, fileName);
          res = await authFetch(`/api/albums/${encodeURIComponent(cleanId)}/cover`, {
            method: 'POST',
            body: formData,
          });
        } else {
          res = await authFetch(`/api/albums/${encodeURIComponent(cleanId)}/cover`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image: trimmedUrl }),
          });
        }
      } else {
        // Static deployment (Netlify): Swagger PUT /albums/updateImage/{trackingId} expects JSON { "image": "<url>" }
        let jsonImageValue = trimmedUrl;
        if (uploadBlob && !jsonImageValue) {
          jsonImageValue = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
            reader.onerror = () => resolve('');
            reader.readAsDataURL(uploadBlob);
          });
        }

        res = await authFetch(`/albums/updateImage/${encodeURIComponent(cleanId)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', accept: '*/*' },
          body: JSON.stringify({ image: jsonImageValue }),
        });
      }

      const parsed = await parseImageResponse(res);
      if (parsed.success) {
        if (isStaticDeployment() && !parsed.localOverride) {
          try {
            const raw = localStorage.getItem('titan_album_image_overrides');
            if (raw) {
              const map = JSON.parse(raw) as Record<string, string>;
              delete map[cleanId];
              localStorage.setItem('titan_album_image_overrides', JSON.stringify(map));
            }
          } catch {
            // ignore storage errors
          }
        }
        return parsed;
      }

      // On static deployment (Netlify), if Render returns 403/401 or rejects a local data-URI,
      // persist local cover override cleanly instead of failing.
      if (
        isStaticDeployment() &&
        ((parsed as any).status === 403 ||
          (parsed as any).status === 401 ||
          Boolean(payload.file))
      ) {
        const savedUrl = await saveStaticImageOverride();
        if (savedUrl) {
          return {
            success: true,
            localOverride: true,
            trackingId: cleanId,
            imageAlbum: savedUrl,
            message: 'Photo enregistrée localement dans le tableau de bord.',
          };
        }
      }

      return parsed;
    } catch (err) {
      if (isStaticDeployment()) {
        const savedUrl = await saveStaticImageOverride();
        if (savedUrl) {
          return {
            success: true,
            localOverride: true,
            trackingId: cleanId,
            imageAlbum: savedUrl,
            message: 'Photo enregistrée localement dans le tableau de bord.',
          };
        }
      }
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Erreur réseau lors de la mise à jour',
      };
    }
  },

  // ================= ARTISTS & USERS (/user/allArtist & /user/allClient) =================
  async getAllArtists(): Promise<Artist[]> {
    const list: Artist[] = [];
    const seenIds = new Set<string>();
    let hasLiveBackendUsers = false;

    // 1. Fetch artists from /user/allArtist
    try {
      const res = await authFetch('/user/allArtist');
      if (res.ok) {
        const isMockFallback = res.headers.get('X-Backend-Origin') === 'local-mock-fallback';
        const text = await res.text();
        try {
          const data = JSON.parse(text);
          const rawArtists: any[] = Array.isArray(data) ? data : data.artists || [];
          if (!isMockFallback && rawArtists.length > 0) {
            hasLiveBackendUsers = true;
          }
          rawArtists.forEach((a: any) => {
            const trackingId = a.trackingId || a.id || '';
            if (trackingId && !seenIds.has(trackingId)) {
              seenIds.add(trackingId);
              list.push({
                trackingId,
                firstName: a.firstName || a.FirstName || '',
                lastName: a.lastName || a.LastName || '',
                alias: a.alias || a.Alias || `${a.firstName || ''} ${a.lastName || ''}`.trim() || 'Artiste',
                phone: a.phone || a.Phone || '',
                email: a.email || a.Email || '',
                password: a.password || a.Password || '',
                description: a.description || 'Artiste enregistré sur Swagger',
                connectionCode: a.connectionCode || a.activation_code || (a.password ? a.password.slice(0, 10) : 'ART-KEY'),
                createdAt: a.createdAt || new Date().toISOString(),
                role: 'ARTIST',
                rawResponse: a,
              });
            }
          });
        } catch {
          // ignore parse error
        }
      }
    } catch (err) {
      console.warn('Erreur lecture /user/allArtist', err);
    }

    // 2. Fetch clients from /user/allClient (like Test User, doe john, lil lil...)
    try {
      const resClient = await authFetch('/user/allClient');
      if (resClient.ok) {
        const isMockFallback = resClient.headers.get('X-Backend-Origin') === 'local-mock-fallback';
        const textClient = await resClient.text();
        try {
          const dataClient = JSON.parse(textClient);
          const rawClients: any[] = Array.isArray(dataClient) ? dataClient : dataClient.clients || [];
          if (!isMockFallback && rawClients.length > 0) {
            hasLiveBackendUsers = true;
          }
          rawClients.forEach((c: any) => {
            const trackingId = c.trackingId || c.id || '';
            if (trackingId && !seenIds.has(trackingId)) {
              seenIds.add(trackingId);
              const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim();
              list.push({
                trackingId,
                firstName: c.firstName || '',
                lastName: c.lastName || '',
                alias: c.alias || fullName || 'Client',
                phone: c.phone || '',
                email: c.email || '',
                password: c.password || '',
                description: c.description || 'Compte Client enregistré sur Swagger',
                connectionCode: c.connectionCode || 'CLIENT-KEY',
                createdAt: c.createdAt || new Date().toISOString(),
                role: 'CLIENT',
                rawResponse: c,
              });
            }
          });
        } catch {
          // ignore parse error
        }
      }
    } catch (err) {
      console.warn('Erreur lecture /user/allClient', err);
    }

    // 3. Fallback to /user/all if list empty
    if (list.length === 0) {
      try {
        const res2 = await authFetch('/user/all');
        if (res2.ok) {
          const text2 = await res2.text();
          const data2 = JSON.parse(text2);
          const rawList2: any[] = Array.isArray(data2) ? data2 : data2.artists || [];
          rawList2.forEach((a: any) => {
            const trackingId = a.trackingId || '';
            if (trackingId && !seenIds.has(trackingId)) {
              seenIds.add(trackingId);
              list.push({
                trackingId,
                firstName: a.firstName || '',
                lastName: a.lastName || '',
                alias: a.alias || `${a.firstName || ''} ${a.lastName || ''}`.trim() || 'Artiste',
                phone: a.phone || '',
                email: a.email || '',
                password: a.password || '',
                description: a.description || '',
                connectionCode: 'ART-KEY',
                createdAt: new Date().toISOString(),
                role: 'ARTIST',
                rawResponse: a,
              });
            }
          });
        }
      } catch {
        // fallback
      }
    }

    // 4. Only merge local storage mock artists when live backend users are unavailable
    if (!hasLiveBackendUsers) {
      const storedLocal = localStorage.getItem('titan_registered_artists');
      if (storedLocal) {
        try {
          const localArr: Artist[] = JSON.parse(storedLocal);
          localArr.forEach((la) => {
            if (la.trackingId && !seenIds.has(la.trackingId)) {
              seenIds.add(la.trackingId);
              list.push(la);
            }
          });
        } catch {
          // ignore
        }
      }
    }

    return list;
  },

  async registerArtist(payload: {
    firstName: string;
    lastName: string;
    alias: string;
    phone: string;
    email: string;
    password?: string;
    description: string;
  }): Promise<{
    success: boolean;
    message: string;
    trackingId?: string;
    artisteTrackingId?: string;
    connectionCode?: string;
    artist?: Artist;
    origin?: 'swagger_real' | 'local_fallback';
    errorDetails?: string;
  }> {
    // Exact Swagger Schema:
    // { firstName, lastName, alias, phone, email, password, description }
    const swaggerPayload = {
      firstName: payload.firstName.trim(),
      lastName: payload.lastName.trim(),
      alias: payload.alias.trim(),
      phone: payload.phone.trim(),
      email: payload.email.trim(),
      password: payload.password || 'TitanSecure2026!',
      description: payload.description.trim(),
    };

    const clientMode = localStorage.getItem('backend_client_mode') || 'proxy';
    const clientTarget = (localStorage.getItem('backend_target_url') || 'https://titan-tune-backend-kd.onrender.com').replace(/\/$/, '');

    let resultData: any;
    let isRealSwagger = false;

    if (clientMode === 'browser_direct') {
      try {
        const res = await authFetch(`${clientTarget}/user/registerArtist`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(swaggerPayload),
        });
        resultData = await res.json();
        isRealSwagger = true;
      } catch (err: unknown) {
        return {
          success: false,
          message: `Échec d'appel direct vers ${clientTarget}/user/registerArtist`,
          errorDetails: err instanceof Error ? err.message : String(err),
        };
      }
    } else {
      // Express proxy
      const res = await authFetch('/user/registerArtist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(swaggerPayload),
      });
      isRealSwagger = res.headers.get('X-Backend-Origin') !== 'local-mock-fallback';
      resultData = await res.json();
    }

    // Backend responds with { activation_code: "...", content: { trackingId, FirstName, LastName, ... } }
    const artistContent = resultData.content || resultData.artist || resultData.user || resultData;
    const resolvedTrackingId =
      artistContent.trackingId ||
      resultData.trackingId ||
      resultData.artisteTrackingId ||
      (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `usr_${Date.now()}`);

    const resolvedConnectionCode =
      resultData.activation_code ||
      resultData.connectionCode ||
      artistContent.connectionCode ||
      artistContent.activation_code ||
      `ART-${Math.floor(100000 + Math.random() * 900000)}`;

    const createdArtistObj: Artist = {
      trackingId: resolvedTrackingId,
      firstName: artistContent.FirstName || payload.firstName.trim(),
      lastName: artistContent.LastName || payload.lastName.trim(),
      alias: artistContent.Alias || payload.alias.trim() || `${payload.firstName} ${payload.lastName}`.trim(),
      phone: artistContent.Phone || payload.phone.trim(),
      email: artistContent.Email || payload.email.trim(),
      password: artistContent.Password || payload.password,
      description: artistContent.description || payload.description.trim(),
      connectionCode: resolvedConnectionCode,
      createdAt: new Date().toISOString(),
      rawResponse: resultData,
    };

    try {
      const stored = localStorage.getItem('titan_registered_artists');
      const list: Artist[] = stored ? JSON.parse(stored) : [];
      list.unshift(createdArtistObj);
      localStorage.setItem('titan_registered_artists', JSON.stringify(list));
    } catch {}

    return {
      success: resultData.success !== false,
      message: resultData.message || `Artiste créé avec succès ! Code de connexion : ${resolvedConnectionCode}`,
      trackingId: resolvedTrackingId,
      artisteTrackingId: resolvedTrackingId,
      connectionCode: resolvedConnectionCode,
      artist: createdArtistObj,
      origin: isRealSwagger ? 'swagger_real' : 'local_fallback',
    };
  },

  // ================= CATEGORIES =================
  async getAllCategories(): Promise<Category[]> {
    try {
      // First try /categories/all (live Swagger)
      const res = await authFetch('/categories/all');
      if (res.ok) {
        const data = await res.json();
        const list: Category[] = Array.isArray(data) ? data : data.categories || [];
        return list;
      }
    } catch {
      // Fallback
    }

    try {
      const res2 = await authFetch('/categorie/getAll');
      if (res2.ok) {
        const data2 = await res2.json();
        return Array.isArray(data2) ? data2 : data2.categories || [];
      }
    } catch {
      // Fallback
    }

    try {
      const res3 = await authFetch('/categorie/all');
      if (res3.ok) {
        const data3 = await res3.json();
        return Array.isArray(data3) ? data3 : data3.categories || [];
      }
    } catch {}

    return [];
  },

  // Swagger: POST /categories/create or /categorie/create
  // Payload: { "nomCategorie": "string" }
  async createCategory(payload: { nomCategorie: string }): Promise<{
    success: boolean;
    message: string;
    trackingId?: string;
    nomCategorie?: string;
    category?: Category;
    origin?: 'swagger_real' | 'local_fallback';
  }> {
    const swaggerPayload = {
      nomCategorie: payload.nomCategorie.trim(),
    };

    const clientMode = localStorage.getItem('backend_client_mode') || 'proxy';
    const clientTarget = (localStorage.getItem('backend_target_url') || 'https://titan-tune-backend-kd.onrender.com').replace(/\/$/, '');

    // Browser direct call if configured
    if (clientMode === 'browser_direct') {
      try {
        const res = await authFetch(`${clientTarget}/categories/create`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'bypass-tunnel-reminder': 'true' },
          body: JSON.stringify(swaggerPayload),
        });
        const data = await res.json();
        return {
          ...data,
          origin: 'swagger_real',
        };
      } catch (err) {
        console.warn('Browser direct createCategory failed', err);
      }
    }

    // Default Proxy route: try /categories/create then /categorie/create
    try {
      const res = await authFetch('/categories/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(swaggerPayload),
      });
      const isFallback = res.headers.get('X-Backend-Origin') === 'local-mock-fallback';
      const data = await res.json();
      return {
        ...data,
        origin: isFallback ? 'local_fallback' : 'swagger_real',
        trackingId: data.trackingId || data.category?.trackingId,
        nomCategorie: data.nomCategorie || data.category?.nomCategorie || payload.nomCategorie,
      };
    } catch {
      const res2 = await authFetch('/categorie/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(swaggerPayload),
      });
      const data2 = await res2.json();
      return {
        ...data2,
        trackingId: data2.trackingId || data2.category?.trackingId,
        nomCategorie: data2.nomCategorie || data2.category?.nomCategorie || payload.nomCategorie,
      };
    }
  },

  async deleteCategory(trackingId: string): Promise<{ success: boolean; message: string }> {
    try {
      const res = await authFetch(`/categories/delete/${trackingId}`, {
        method: 'DELETE',
      });
      return await res.json();
    } catch {
      const res2 = await authFetch(`/categorie/delete/${trackingId}`, {
        method: 'DELETE',
      });
      return await res2.json();
    }
  },

  // ================= NOTIFICATIONS =================
  async getAllNotifications(): Promise<AppNotification[]> {
    try {
      const res = await authFetch('/notification/all');
      if (res.ok) {
        const text = await res.text();
        try {
          const data = JSON.parse(text);
          return Array.isArray(data) ? data : data.notifications || [];
        } catch {
          return [];
        }
      }
    } catch {
      // Safe fallback on 401 or network error
    }
    return [];
  },

  async broadcastNotification(payload: {
    title: string;
    body: string;
    image?: string;
    targetAudience?: string;
  }): Promise<{ success: boolean; message: string; notification?: AppNotification }> {
    const res = await authFetch('/notification/broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  // ================= STATS =================
  async getStats(): Promise<DashboardStats> {
    if (!isStaticDeployment()) {
      try {
        const res = await authFetch('/api/stats');
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          return await res.json();
        }
      } catch {
        // Fallback
      }
    }
    return {
      songsCount: 0,
      playlistsCount: 0,
      albumsCount: 0,
      notificationsCount: 0,
      totalPlays: 0,
    };
  },

  // --- STATS ENDPOINT BUILDERS ---
  songLikeCountPath(songTrackingId: string): string {
    return `/stats/nbrLikeForOneSong/${encodeURIComponent(songTrackingId)}`;
  },

  songListenCountPath(songTrackingId: string): string {
    return `/stats/nbrTotalEcoute/${encodeURIComponent(songTrackingId)}`;
  },

  // Swagger: GET /stats/nbrLikeForOneSong/{songTrackingId}
  async getSongLikesCount(songTrackingId: string): Promise<number> {
    const cleanId = (songTrackingId || '').trim();
    if (!cleanId) return 0;

    const parseNumeric = (text: string): number | null => {
      const trimmed = text.trim();
      if (!trimmed) return null;
      try {
        const json = JSON.parse(trimmed);
        if (typeof json === 'number') return json;
        if (typeof json?.totalLikes === 'number') return json.totalLikes;
        if (typeof json?.nbrLike === 'number') return json.nbrLike;
        if (typeof json?.count === 'number') return json.count;
      } catch {
        // plain number text
      }
      const parsed = parseInt(trimmed, 10);
      return isNaN(parsed) ? null : parsed;
    };

    const path = this.songLikeCountPath(cleanId);
    const clientMode = localStorage.getItem('backend_client_mode') || 'proxy';
    const clientTarget = (
      localStorage.getItem('backend_target_url') || 'https://titan-tune-backend-kd.onrender.com'
    ).replace(/\/$/, '');

    if (clientMode === 'browser_direct') {
      try {
        const res = await authFetch(`${clientTarget}${path}`, { headers: { accept: '*/*' } });
        if (res.ok) {
          const val = parseNumeric(await res.text());
          if (val !== null) return val;
        }
      } catch {
        // fallback to proxy
      }
    }

    try {
      const res = await authFetch(path, { headers: { accept: '*/*' } });
      if (res.ok) {
        const val = parseNumeric(await res.text());
        if (val !== null) return val;
      }
    } catch {
      // ignore
    }
    return 0;
  },

  // Chanson la plus likée via /stats/nbrLikeForOneSong/{songTrackingId}
  async getSongWithMostLike(candidateSongs?: Song[]): Promise<{ titre: string; total_liked: number }> {
    if (candidateSongs && candidateSongs.length > 0) {
      try {
        const checks = await Promise.all(
          candidateSongs.map(async (s) => {
            const id = s.trackingIdSong || s.trackingId || '';
            const count = id ? await this.getSongLikesCount(id) : 0;
            return { titre: s.titre, total_liked: count };
          })
        );
        const best = checks.reduce(
          (acc, cur) => (cur.total_liked > acc.total_liked ? cur : acc),
          checks[0]
        );
        if (best) return best;
      } catch {
        // Fallback
      }
      return {
        titre: candidateSongs[0].titre,
        total_liked: candidateSongs[0].likes || 0,
      };
    }

    return {
      titre: 'Aucun titre',
      total_liked: 0,
    };
  },

  // Swagger: GET /stats/nbrTotalEcoute/{songTrackingId} - Nombre total d'écoutes par chanson
  async getSongPlays(trackingIdSong: string, titre?: string): Promise<number> {
    const cleanId = (trackingIdSong || '').trim();
    if (!cleanId) return 0;

    const parseNumeric = (text: string): number | null => {
      const trimmed = text.trim();
      if (!trimmed) return null;
      try {
        const json = JSON.parse(trimmed);
        if (typeof json === 'number') return json;
        if (typeof json?.nbrTotalEcoute === 'number') return json.nbrTotalEcoute;
        if (typeof json?.count === 'number') return json.count;
      } catch {
        // plain number text
      }
      const parsed = parseInt(trimmed, 10);
      return isNaN(parsed) ? null : parsed;
    };

    const path = this.songListenCountPath(cleanId);
    const clientMode = localStorage.getItem('backend_client_mode') || 'proxy';
    const clientTarget = (
      localStorage.getItem('backend_target_url') || 'https://titan-tune-backend-kd.onrender.com'
    ).replace(/\/$/, '');

    if (clientMode === 'browser_direct') {
      try {
        const res = await authFetch(`${clientTarget}${path}`, { headers: { accept: '*/*' } });
        if (res.ok) {
          const val = parseNumeric(await res.text());
          if (val !== null) return val;
        }
      } catch {
        // fallback to proxy
      }
    }

    try {
      const res = await authFetch(path, { headers: { accept: '*/*' } });
      if (res.ok) {
        const val = parseNumeric(await res.text());
        if (val !== null) return val;
      }
    } catch {
      // Fallback to /songEcouter/search/{title}
    }

    if (titre && titre.trim()) {
      const records = await this.searchSongListens(titre.trim());
      const uniqueIds = new Set<string>();
      records.forEach((rec) => {
        if (rec.songTrackingId === cleanId) {
          uniqueIds.add(rec.trackingId);
        }
      });
      return uniqueIds.size;
    }

    return 0;
  },

  // Swagger: GET /stats/totalEcouteAll - Nombre total d'écoutes sur la plateforme
  async getTotalEcouteAll(): Promise<number> {
    try {
      const res = await authFetch('/stats/totalEcouteAll', { headers: { accept: '*/*' } });
      if (res.ok) {
        const text = (await res.text()).trim();
        if (!text) return 0;
        try {
          const json = JSON.parse(text);
          if (typeof json === 'number') return json;
          if (typeof json?.totalEcoute === 'number') return json.totalEcoute;
          if (typeof json?.count === 'number') return json.count;
        } catch {
          // plain numeric text
        }
        const parsed = parseInt(text, 10);
        return isNaN(parsed) ? 0 : parsed;
      }
    } catch {
      // ignore
    }
    return 0;
  },

  // Swagger: GET /suivre/nbrFollowers/{trackingIdArtiste}
  async getArtistFollowersCount(trackingIdArtiste: string): Promise<number> {
    const cleanId = (trackingIdArtiste || '').trim();
    if (!cleanId) return 0;
    try {
      const res = await authFetch(`/suivre/nbrFollowers/${encodeURIComponent(cleanId)}`, {
        headers: { accept: '*/*' },
      });
      if (res.ok) {
        const text = (await res.text()).trim();
        if (!text) return 0;
        try {
          const json = JSON.parse(text);
          if (typeof json === 'number') return json;
          if (typeof json?.nbrFollowers === 'number') return json.nbrFollowers;
          if (typeof json?.count === 'number') return json.count;
        } catch {
          // plain numeric text
        }
        const parsed = parseInt(text, 10);
        return isNaN(parsed) ? 0 : parsed;
      }
    } catch {
      // ignore
    }
    return 0;
  },

  // ================= SONG ECOUTER (/songEcouter/*) =================
  // Swagger: POST /songEcouter/register/{trackingIdUser}/{trackingIdSong}
  async registerSongListen(
    trackingIdUser: string,
    trackingIdSong: string
  ): Promise<{ success: boolean; message: string }> {
    const cleanUser = (trackingIdUser || '').trim();
    const cleanSong = (trackingIdSong || '').trim();
    if (!cleanUser || !cleanSong) {
      return { success: false, message: 'trackingIdUser et trackingIdSong requis' };
    }

    const clientMode = localStorage.getItem('backend_client_mode') || 'proxy';
    const clientTarget = (
      localStorage.getItem('backend_target_url') || 'https://titan-tune-backend-kd.onrender.com'
    ).replace(/\/$/, '');

    const urlPath = `/songEcouter/register/${encodeURIComponent(cleanUser)}/${encodeURIComponent(cleanSong)}`;

    if (clientMode === 'browser_direct') {
      try {
        const res = await authFetch(`${clientTarget}${urlPath}`, {
          method: 'POST',
          headers: { accept: '*/*' },
        });
        if (res.ok) {
          return { success: true, message: 'Écoute enregistrée' };
        }
      } catch (err) {
        console.warn('Browser direct registerSongListen failed, falling back to proxy', err);
      }
    }

    try {
      const res = await authFetch(urlPath, {
        method: 'POST',
        headers: { accept: '*/*' },
      });
      if (res.ok) {
        return { success: true, message: 'Écoute enregistrée' };
      }
      const errText = await res.text().catch(() => '');
      return {
        success: false,
        message: errText || `Erreur serveur (HTTP ${res.status})`,
      };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Erreur réseau',
      };
    }
  },

  // Swagger: GET /songEcouter/search/{title}
  async searchSongListens(title: string): Promise<SongListenRecord[]> {
    const cleanTitle = (title || '').trim();
    if (!cleanTitle) return [];

    const clientMode = localStorage.getItem('backend_client_mode') || 'proxy';
    const clientTarget = (
      localStorage.getItem('backend_target_url') || 'https://titan-tune-backend-kd.onrender.com'
    ).replace(/\/$/, '');

    const urlPath = `/songEcouter/search/${encodeURIComponent(cleanTitle)}`;

    if (clientMode === 'browser_direct') {
      try {
        const res = await authFetch(`${clientTarget}${urlPath}`, {
          headers: { accept: '*/*' },
        });
        if (res.ok) {
          const data = await res.json();
          return Array.isArray(data) ? data : [];
        }
      } catch (err) {
        console.warn('Browser direct searchSongListens failed, falling back to proxy', err);
      }
    }

    try {
      const res = await authFetch(urlPath, {
        headers: { accept: '*/*' },
      });
      if (res.ok) {
        const text = await res.text();
        if (!text.trim()) return [];
        const data = JSON.parse(text);
        return Array.isArray(data) ? data : [];
      }
    } catch {
      // Fallback
    }
    return [];
  },

  // Agrège uniquement les chansons des albums enregistrés et récupère leurs écoutes (/stats/nbrTotalEcoute) & likes (/stats/nbrLikeForOneSong)
  async getAlbumSongsListenStats(
    albums: Album[],
    allSongs: Song[]
  ): Promise<{
    items: Array<{
      song: Song;
      album: Album;
      playCount: number;
      likeCount: number;
    }>;
    totalListens: number;
    totalLikes: number;
  }> {
    if (!albums || albums.length === 0) {
      return { items: [], totalListens: 0, totalLikes: 0 };
    }

    // Fetch /song/getByAlbum/{id} for each registered album in parallel
    const perAlbumResults = await Promise.allSettled(
      albums.map(async (alb) => {
        const albumId = alb.trackingId || alb.trackingIdAlbum || '';
        if (!albumId) return { album: alb, songs: [] as Song[] };
        const fetched = await this.getSongsByAlbum(albumId);
        const fallbackSongs = allSongs.filter(
          (s) =>
            s.albumTrackingId &&
            (s.albumTrackingId === albumId ||
              s.albumTrackingId === alb.trackingId ||
              s.albumTrackingId === alb.trackingIdAlbum)
        );
        const combined =
          fetched.length > 0 ? fetched : alb.songs && alb.songs.length > 0 ? alb.songs : fallbackSongs;
        return { album: alb, songs: combined };
      })
    );

    const songMap = new Map<string, { song: Song; album: Album }>();
    perAlbumResults.forEach((res) => {
      if (res.status !== 'fulfilled') return;
      const { album, songs } = res.value;
      songs.forEach((s) => {
        const songId = s.trackingIdSong || s.trackingId || '';
        if (songId && !songMap.has(songId)) {
          songMap.set(songId, {
            song: {
              ...s,
              trackingIdSong: songId,
              trackingId: songId,
              imageAlbum: s.imageAlbum || album.imageAlbum,
              albumTrackingId: s.albumTrackingId || album.trackingId || album.trackingIdAlbum,
            },
            album,
          });
        }
      });
    });

    const entries = Array.from(songMap.values());
    if (entries.length === 0) {
      return { items: [], totalListens: 0, totalLikes: 0 };
    }

    // Fetch real listen count (/stats/nbrTotalEcoute/{id}) & like count (/stats/nbrLikeForOneSong/{id}) for each song
    const statsPerSong = await Promise.all(
      entries.map(async ({ song, album }) => {
        const songId = song.trackingIdSong;
        const [playCount, likeCount] = await Promise.all([
          this.getSongPlays(songId, song.titre),
          this.getSongLikesCount(songId),
        ]);
        return {
          song: { ...song, plays: playCount, likes: likeCount },
          album,
          playCount,
          likeCount,
        };
      })
    );

    const totalListens = statsPerSong.reduce((sum, item) => sum + item.playCount, 0);
    const totalLikes = statsPerSong.reduce((sum, item) => sum + item.likeCount, 0);

    return { items: statsPerSong, totalListens, totalLikes };
  },

  // ================= HOME CONFIG (NEWS) =================
  async getHomeConfig(): Promise<HomeConfig> {
    const clientMode = localStorage.getItem('backend_client_mode') || 'proxy';
    const clientTarget = (
      localStorage.getItem('backend_target_url') || 'https://titan-tune-backend-kd.onrender.com'
    ).replace(/\/$/, '');

    const normalize = (data: any): HomeConfig => ({
      id: typeof data?.id === 'number' ? data.id : undefined,
      backgroundImageUrl: String(data?.backgroundImageUrl || ''),
      featuredTitle: String(data?.featuredTitle || ''),
      featuredSubtitle: String(data?.featuredSubtitle || ''),
      featuredArtist: String(data?.featuredArtist || ''),
      featuredImageUrl: String(data?.featuredImageUrl || ''),
      updatedAt: data?.updatedAt ? String(data.updatedAt) : undefined,
    });

    if (clientMode === 'browser_direct') {
      try {
        const res = await authFetch(`${clientTarget}/home/config`, {
          headers: { accept: 'application/json' },
        });
        if (res.ok) {
          return normalize(await res.json());
        }
      } catch (err) {
        console.warn('Browser direct getHomeConfig failed, falling back to proxy', err);
      }
    }

    const res = await authFetch('/home/config', {
      headers: { accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`Impossible de charger la configuration d'accueil (HTTP ${res.status})`);
    }
    return normalize(await res.json());
  },

  async updateHomeConfig(payload: HomeConfig): Promise<{
    success: boolean;
    message: string;
    config: HomeConfig;
    origin: 'swagger_real' | 'local_fallback';
  }> {
    const bodyPayload: HomeConfig = {
      backgroundImageUrl: (payload.backgroundImageUrl || '').trim(),
      featuredTitle: (payload.featuredTitle || '').trim(),
      featuredSubtitle: (payload.featuredSubtitle || '').trim(),
      featuredArtist: (payload.featuredArtist || '').trim(),
      featuredImageUrl: (payload.featuredImageUrl || '').trim(),
    };
    if (typeof payload.id === 'number') {
      bodyPayload.id = payload.id;
    }

    const clientMode = localStorage.getItem('backend_client_mode') || 'proxy';
    const clientTarget = (
      localStorage.getItem('backend_target_url') || 'https://titan-tune-backend-kd.onrender.com'
    ).replace(/\/$/, '');

    const normalize = (data: any): HomeConfig => ({
      id: typeof data?.id === 'number' ? data.id : payload.id,
      backgroundImageUrl: String(data?.backgroundImageUrl ?? bodyPayload.backgroundImageUrl),
      featuredTitle: String(data?.featuredTitle ?? bodyPayload.featuredTitle),
      featuredSubtitle: String(data?.featuredSubtitle ?? bodyPayload.featuredSubtitle),
      featuredArtist: String(data?.featuredArtist ?? bodyPayload.featuredArtist),
      featuredImageUrl: String(data?.featuredImageUrl ?? bodyPayload.featuredImageUrl),
      updatedAt: data?.updatedAt ? String(data.updatedAt) : new Date().toISOString(),
    });

    if (clientMode === 'browser_direct') {
      try {
        const res = await authFetch(`${clientTarget}/home/config`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', accept: 'application/json' },
          body: JSON.stringify(bodyPayload),
        });
        const text = await res.text();
        let data: any = {};
        if (text.trim()) {
          try {
            data = JSON.parse(text);
          } catch {
            data = { message: text.trim() };
          }
        }
        if (!res.ok) {
          throw new Error(data.message || data.error || `Erreur serveur (HTTP ${res.status})`);
        }
        return {
          success: true,
          message: 'Configuration News mise à jour avec succès sur le backend.',
          config: normalize(data),
          origin: 'swagger_real',
        };
      } catch (err) {
        if (err instanceof TypeError) {
          console.warn('Browser direct updateHomeConfig failed, falling back to proxy', err);
        } else {
          throw err;
        }
      }
    }

    const res = await authFetch('/home/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(bodyPayload),
    });
    const isFallback = res.headers.get('X-Backend-Origin') === 'local-mock-fallback';
    const text = await res.text();
    let data: any = {};
    if (text.trim()) {
      try {
        data = JSON.parse(text);
      } catch {
        data = { message: text.trim() };
      }
    }
    if (!res.ok) {
      throw new Error(data.message || data.error || `Erreur serveur (HTTP ${res.status})`);
    }
    return {
      success: true,
      message: isFallback
        ? 'Configuration enregistrée en mode local autonome.'
        : 'Configuration News mise à jour avec succès sur le backend.',
      config: normalize(data),
      origin: isFallback ? 'local_fallback' : 'swagger_real',
    };
  },

  // ================= SWAGGER BACKEND =================
  async getBackendStatus(): Promise<{
    targetUrl: string;
    swaggerUrl: string;
    isConnected: boolean;
    mode: 'proxy_with_fallback' | 'proxy_strict' | 'browser_direct' | 'mock';
    latency?: number;
    errorMessage?: string;
    lastChecked?: string;
  }> {
    const clientTarget = (
      localStorage.getItem('backend_target_url') || DEFINITIVE_BACKEND_URL
    ).replace(/\/$/, '');

    if (!isStaticDeployment()) {
      try {
        const res = await authFetch('/api/backend/status');
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          const data = await res.json();
          const clientMode = localStorage.getItem('backend_client_mode');
          if (clientMode === 'browser_direct') {
            data.mode = 'browser_direct';
          }
          return data;
        }
      } catch {
        // Fallback to direct Render health check
      }
    }

    const start = performance.now();
    try {
      const healthRes = await fetch(`${clientTarget}/health`);
      if (healthRes.ok) {
        return {
          targetUrl: clientTarget,
          swaggerUrl: `${clientTarget}/swagger-ui/index.html`,
          isConnected: true,
          mode: 'browser_direct',
          latency: Math.round(performance.now() - start),
          lastChecked: new Date().toISOString(),
        };
      }
    } catch {
      // ignore probe failure
    }

    return {
      targetUrl: clientTarget,
      swaggerUrl: `${clientTarget}/swagger-ui/index.html`,
      isConnected: false,
      mode: isStaticDeployment() ? 'browser_direct' : 'proxy_with_fallback',
      errorMessage: 'Backend inaccessible',
    };
  },

  async updateBackendConfig(payload: {
    targetUrl?: string;
    mode?: 'proxy_with_fallback' | 'proxy_strict' | 'browser_direct' | 'mock';
  }): Promise<{
    success: boolean;
    targetUrl: string;
    swaggerUrl: string;
    mode: 'proxy_with_fallback' | 'proxy_strict' | 'browser_direct' | 'mock';
  }> {
    const fallbackUrl = (payload.targetUrl || DEFINITIVE_BACKEND_URL).replace(/\/$/, '');
    if (isStaticDeployment()) {
      return {
        success: true,
        targetUrl: fallbackUrl,
        swaggerUrl: `${fallbackUrl}/swagger-ui/index.html`,
        mode: payload.mode || 'browser_direct',
      };
    }
    const res = await authFetch('/api/backend/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  // Récupère la spécification OpenAPI directe depuis Swagger (/v3/api-docs)
  async getSwaggerOpenApiSpec(): Promise<{
    controllers: Array<{
      tag: string;
      endpoints: Array<{
        method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
        path: string;
        desc: string;
        operationId?: string;
        params?: string[];
      }>;
    }>;
    rawPathsCount: number;
  }> {
    const clientMode = localStorage.getItem('backend_client_mode') || 'proxy';
    const clientTarget = (
      localStorage.getItem('backend_target_url') || 'https://titan-tune-backend-kd.onrender.com'
    ).replace(/\/$/, '');

    let doc: any = null;
    if (clientMode === 'browser_direct') {
      try {
        const res = await authFetch(`${clientTarget}/v3/api-docs`, { headers: { accept: '*/*' } });
        if (res.ok) doc = await res.json();
      } catch {
        // fallback to proxy
      }
    }

    if (!doc) {
      const res = await authFetch('/v3/api-docs', { headers: { accept: '*/*' } });
      if (res.ok) {
        doc = await res.json();
      }
    }

    if (!doc || !doc.paths) {
      return { controllers: [], rawPathsCount: 0 };
    }

    const byTag = new Map<
      string,
      Array<{
        method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
        path: string;
        desc: string;
        operationId?: string;
        params?: string[];
      }>
    >();

    let rawPathsCount = 0;
    for (const [pathStr, methodsObj] of Object.entries<any>(doc.paths)) {
      for (const [methodKey, op] of Object.entries<any>(methodsObj || {})) {
        const upperMethod = methodKey.toUpperCase();
        if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(upperMethod)) continue;
        rawPathsCount += 1;
        const tag = (Array.isArray(op?.tags) && op.tags[0]) || 'default';
        const params = Array.isArray(op?.parameters)
          ? op.parameters.map((p: any) => `${p.name} (${p.in})`)
          : [];
        const desc = op?.summary || op?.description || op?.operationId || pathStr;
        if (!byTag.has(tag)) byTag.set(tag, []);
        byTag.get(tag)!.push({
          method: upperMethod as 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
          path: pathStr,
          desc,
          operationId: op?.operationId,
          params,
        });
      }
    }

    const priorityOrder = [
      'home-config-controller',
      'stats-controller',
      'song-ecouter-controller',
      'song-controller',
      'album-controller',
      'playlist-controller',
      'category-controller',
      'favorite-controller',
      'auth-controller',
    ];

    const controllers = Array.from(byTag.entries())
      .map(([tag, endpoints]) => ({ tag, endpoints }))
      .sort((a, b) => {
        const idxA = priorityOrder.indexOf(a.tag);
        const idxB = priorityOrder.indexOf(b.tag);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return a.tag.localeCompare(b.tag);
      });

    return { controllers, rawPathsCount };
  },
};

