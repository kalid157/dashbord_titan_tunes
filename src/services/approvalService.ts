import { PendingSubmission } from '../types';
import { authFetch, isStaticDeployment } from './authSession';
import { api } from './api';

const LOCAL_STORAGE_KEY = 'titan_pending_approvals_v1';

function readLocalSubmissions(): PendingSubmission[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalSubmissions(list: PendingSubmission[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

function makeSubmissionId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export const approvalService = {
  async listSubmissions(artistTrackingId?: string): Promise<PendingSubmission[]> {
    if (!isStaticDeployment()) {
      try {
        const query = artistTrackingId
          ? `?artistTrackingId=${encodeURIComponent(artistTrackingId)}`
          : '';
        const res = await authFetch(`/api/approvals${query}`, {
          headers: { accept: 'application/json' },
        });
        if (res.ok) {
          const data = await res.json();
          const items = Array.isArray(data?.submissions) ? data.submissions : [];
          return items;
        }
      } catch {
        // Fallback to local if server route unavailable
      }
    }

    const local = readLocalSubmissions();
    if (artistTrackingId) {
      return local.filter((s) => s.artistTrackingId === artistTrackingId);
    }
    return local;
  },

  async submitAlbumForApproval(payload: {
    artistTrackingId: string;
    artistName: string;
    artistEmail?: string;
    titreAlbum: string;
    imageAlbum: string;
    genre?: string;
    annee?: number;
  }): Promise<{ success: boolean; message: string; submission: PendingSubmission }> {
    if (!isStaticDeployment()) {
      try {
        const res = await authFetch('/api/approvals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'ALBUM',
            ...payload,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.submission) {
          return {
            success: true,
            message:
              data.message ||
              "Votre album a été transmis pour validation par l'administrateur avant publication.",
            submission: data.submission,
          };
        }
        throw new Error(data?.message || "Erreur lors de l'envoi de la demande");
      } catch (err) {
        if (!isStaticDeployment()) {
          throw err;
        }
      }
    }

    const newSub: PendingSubmission = {
      id: makeSubmissionId('sub_alb'),
      type: 'ALBUM',
      status: 'PENDING',
      artistTrackingId: payload.artistTrackingId,
      artistName: payload.artistName,
      artistEmail: payload.artistEmail,
      titreAlbum: payload.titreAlbum.trim(),
      imageAlbum: payload.imageAlbum.trim(),
      genre: payload.genre || 'Afrobeats',
      annee: payload.annee || new Date().getFullYear(),
      createdAt: new Date().toISOString(),
    };

    const current = readLocalSubmissions();
    writeLocalSubmissions([newSub, ...current]);
    return {
      success: true,
      message:
        "Votre album a été enregistré en attente d'approbation par l'administrateur.",
      submission: newSub,
    };
  },

  async submitSongForApproval(payload: {
    artistTrackingId: string;
    artistName: string;
    artistEmail?: string;
    titre: string;
    audio: string;
    albumTrackingId: string;
    albumTitle?: string;
    categorieTrackingId: string;
    nomCategorie?: string;
    imageAlbum?: string;
  }): Promise<{ success: boolean; message: string; submission: PendingSubmission }> {
    if (!isStaticDeployment()) {
      try {
        const res = await authFetch('/api/approvals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'SONG',
            ...payload,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.submission) {
          return {
            success: true,
            message:
              data.message ||
              "Votre morceau a été transmis pour validation par l'administrateur avant publication.",
            submission: data.submission,
          };
        }
        throw new Error(data?.message || "Erreur lors de l'envoi de la demande");
      } catch (err) {
        if (!isStaticDeployment()) {
          throw err;
        }
      }
    }

    const newSub: PendingSubmission = {
      id: makeSubmissionId('sub_sng'),
      type: 'SONG',
      status: 'PENDING',
      artistTrackingId: payload.artistTrackingId,
      artistName: payload.artistName,
      artistEmail: payload.artistEmail,
      titre: payload.titre.trim(),
      audio: payload.audio.trim(),
      albumTrackingId: payload.albumTrackingId.trim(),
      albumTitle: payload.albumTitle,
      categorieTrackingId: payload.categorieTrackingId.trim(),
      nomCategorie: payload.nomCategorie,
      imageAlbum: payload.imageAlbum,
      createdAt: new Date().toISOString(),
    };

    const current = readLocalSubmissions();
    writeLocalSubmissions([newSub, ...current]);
    return {
      success: true,
      message:
        "Votre morceau a été enregistré en attente d'approbation par l'administrateur.",
      submission: newSub,
    };
  },

  async approveSubmission(
    id: string,
    adminLogin: string
  ): Promise<{
    success: boolean;
    message: string;
    submission?: PendingSubmission;
    publishedTrackingId?: string;
  }> {
    if (!isStaticDeployment()) {
      const res = await authFetch(`/api/approvals/${encodeURIComponent(id)}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        return {
          success: false,
          message: data?.message || 'Échec de la validation',
        };
      }
      return {
        success: true,
        message: data.message || 'Contenu approuvé et publié sur Swagger.',
        submission: data.submission,
        publishedTrackingId: data.publishedTrackingId,
      };
    }

    // Static host mode: Admin executes Swagger creation directly, then updates local queue
    const current = readLocalSubmissions();
    const target = current.find((s) => s.id === id);
    if (!target) {
      return { success: false, message: 'Demande introuvable.' };
    }
    if (target.status !== 'PENDING') {
      return { success: false, message: 'Cette demande a déjà été traitée.' };
    }

    let publishedTrackingId = '';
    if (target.type === 'ALBUM') {
      const res = await api.createAlbum({
        titreAlbum: target.titreAlbum || 'Album sans titre',
        artisteTrackingId: target.artistTrackingId,
        imageAlbum:
          target.imageAlbum ||
          'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&w=600&q=80',
        nomArtiste: target.artistName,
        genre: target.genre,
        annee: target.annee,
      });
      if (!res.success && !res.trackingId) {
        return { success: false, message: res.message || "Échec de publication de l'album sur Swagger." };
      }
      publishedTrackingId = res.trackingId || res.album?.trackingId || res.album?.trackingIdAlbum || '';
    } else {
      const res = await api.createSong({
        titre: target.titre || 'Morceau sans titre',
        audio: target.audio || '',
        albumTrackingId: target.albumTrackingId || '',
        categorieTrackingId: target.categorieTrackingId || '',
        artiste: target.artistName,
        imageAlbum: target.imageAlbum,
        genre: target.nomCategorie,
      });
      if (!res.success && !res.trackingId) {
        return { success: false, message: res.message || 'Échec de publication du morceau sur Swagger.' };
      }
      publishedTrackingId = res.trackingId || res.song?.trackingIdSong || '';
    }

    const updated: PendingSubmission = {
      ...target,
      status: 'APPROVED',
      reviewedAt: new Date().toISOString(),
      reviewedBy: adminLogin,
      publishedTrackingId,
    };
    writeLocalSubmissions(current.map((s) => (s.id === id ? updated : s)));
    return {
      success: true,
      message: 'Contenu approuvé et publié sur le backend Swagger.',
      submission: updated,
      publishedTrackingId,
    };
  },

  async rejectSubmission(
    id: string,
    adminLogin: string,
    reason?: string
  ): Promise<{ success: boolean; message: string; submission?: PendingSubmission }> {
    if (!isStaticDeployment()) {
      const res = await authFetch(`/api/approvals/${encodeURIComponent(id)}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: (reason || '').trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        return {
          success: false,
          message: data?.message || 'Échec du refus',
        };
      }
      return {
        success: true,
        message: data.message || 'Demande refusée.',
        submission: data.submission,
      };
    }

    const current = readLocalSubmissions();
    const target = current.find((s) => s.id === id);
    if (!target) {
      return { success: false, message: 'Demande introuvable.' };
    }
    const updated: PendingSubmission = {
      ...target,
      status: 'REJECTED',
      reviewedAt: new Date().toISOString(),
      reviewedBy: adminLogin,
      rejectionReason: (reason || '').trim() || undefined,
    };
    writeLocalSubmissions(current.map((s) => (s.id === id ? updated : s)));
    return {
      success: true,
      message: 'Demande refusée.',
      submission: updated,
    };
  },
};
