import { API_BASE_URL } from '../config/api';
import { Album } from '../types';
import { authFetch } from './authSession';

export const albumService = {
  /** Récupère tous les albums avec statut calculé */
  async getAll(): Promise<Album[]> {
    let res: Response | null = null;
    try {
      res = await authFetch(`${API_BASE_URL}/albums/all`);
    } catch {
      // Fallback if http://localhost:8081 is blocked by browser mixed-content or offline
      res = await authFetch('/albums/all').catch(() => null);
    }

    if (!res || !res.ok) {
      // Try secondary endpoint
      try {
        res = await authFetch('/albums/all');
      } catch {
        throw new Error('Impossible de charger les albums');
      }
    }

    if (!res.ok) throw new Error('Impossible de charger les albums');
    const data = await res.json();
    const list: Album[] = Array.isArray(data) ? data : data.albums || [];
    return list.map((a: any, idx: number) => ({
      ...a,
      trackingId: a.trackingId || a.trackingIdAlbum || '',
      trackingIdAlbum: a.trackingIdAlbum || a.trackingId || '',
      titreAlbum: a.titreAlbum || 'Album sans titre',
      nomArtiste: a.nomArtiste || 'Artiste',
      imageAlbum: a.imageAlbum || '/assets/aistudio/titan-t_5e7aeea7.png',
      order: a.order !== undefined ? a.order : idx,
      isFree: a.isFree !== undefined ? a.isFree : (idx === 0),
      isVip: a.isVip !== undefined ? a.isVip : (idx > 0),
      isOverridden: a.isOverridden || false,
    }));
  },

  /** Force un album en gratuit */
  async setFree(trackingId: string): Promise<any> {
    let res: Response | null = null;
    const body = JSON.stringify({ isFree: true, isVip: false });
    try {
      res = await authFetch(`${API_BASE_URL}/albums/${trackingId}/access`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body,
      });
    } catch {
      res = null;
    }
    if (!res || !res.ok) {
      res = await authFetch(`/albums/${trackingId}/access`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body,
      });
    }
    if (!res.ok) throw new Error('Erreur lors de la mise à jour');
    return res.json();
  },

  /** Force un album en VIP (verrouillé) */
  async setVip(trackingId: string): Promise<any> {
    let res: Response | null = null;
    const body = JSON.stringify({ isFree: false, isVip: true });
    try {
      res = await authFetch(`${API_BASE_URL}/albums/${trackingId}/access`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body,
      });
    } catch {
      res = null;
    }
    if (!res || !res.ok) {
      res = await authFetch(`/albums/${trackingId}/access`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body,
      });
    }
    if (!res.ok) throw new Error('Erreur lors de la mise à jour');
    return res.json();
  },

  /** Retire l'override (retour à la règle par défaut) */
  async reset(trackingId: string): Promise<any> {
    let res: Response | null = null;
    try {
      res = await authFetch(`${API_BASE_URL}/albums/${trackingId}/reset`, {
        method: 'PATCH',
      });
    } catch {
      res = null;
    }
    if (!res || !res.ok) {
      res = await authFetch(`/albums/${trackingId}/reset`, {
        method: 'PATCH',
      });
    }
    if (!res.ok) throw new Error('Erreur lors du reset');
    return res.json();
  },
};
