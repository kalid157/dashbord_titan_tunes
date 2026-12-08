import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Disc,
  Music,
  Users,
  Headphones,
  Heart,
  Play,
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  UserCheck,
  Tag,
  BarChart3,
} from 'lucide-react';
import { AdminRoute, Album, Artist, PendingSubmission, Song } from '../types';
import { AdminUser } from '../services/authSession';
import { api } from '../services/api';

interface ArtistDashboardProps {
  artistUser: AdminUser;
  artistProfile?: Artist;
  totalArtistsCount: number;
  followersCount: number;
  totalEcouteAll: number;
  myAlbums: Album[];
  mySongs: Song[];
  categoriesCount: number;
  submissions: PendingSubmission[];
  onNavigate: (route: AdminRoute) => void;
  onPlaySong: (song: Song) => void;
  onRefreshStats: () => void;
  showEndpoints?: boolean;
}

export const ArtistDashboard: React.FC<ArtistDashboardProps> = ({
  artistUser,
  artistProfile,
  totalArtistsCount,
  followersCount,
  totalEcouteAll,
  myAlbums,
  mySongs,
  categoriesCount,
  submissions,
  onNavigate,
  onPlaySong,
  onRefreshStats,
  showEndpoints = false,
}) => {
  const [songStats, setSongStats] = useState<Record<string, { plays: number; likes: number }>>({});
  const [loadingStats, setLoadingStats] = useState(false);

  const loadPerSongStats = useCallback(async () => {
    if (mySongs.length === 0) {
      setSongStats({});
      return;
    }
    setLoadingStats(true);
    try {
      const entries = await Promise.all(
        mySongs.map(async (song) => {
          const sid = song.trackingIdSong || song.trackingId || '';
          if (!sid) return [sid, { plays: 0, likes: 0 }] as const;
          const [plays, likes] = await Promise.all([
            api.getSongPlays(sid, song.titre).catch(() => song.plays || 0),
            api.getSongLikesCount(sid).catch(() => song.likes || 0),
          ]);
          return [sid, { plays, likes }] as const;
        })
      );
      const next: Record<string, { plays: number; likes: number }> = {};
      entries.forEach(([sid, val]) => {
        if (sid) next[sid] = val;
      });
      setSongStats(next);
    } finally {
      setLoadingStats(false);
    }
  }, [mySongs]);

  useEffect(() => {
    loadPerSongStats();
  }, [loadPerSongStats]);

  const totalArtistPlays = useMemo(() => {
    return mySongs.reduce((acc, song) => {
      const sid = song.trackingIdSong || song.trackingId || '';
      const val = songStats[sid]?.plays ?? song.plays ?? 0;
      return acc + val;
    }, 0);
  }, [mySongs, songStats]);

  const totalArtistLikes = useMemo(() => {
    return mySongs.reduce((acc, song) => {
      const sid = song.trackingIdSong || song.trackingId || '';
      const val = songStats[sid]?.likes ?? song.likes ?? 0;
      return acc + val;
    }, 0);
  }, [mySongs, songStats]);

  const pendingCount = useMemo(
    () => submissions.filter((s) => s.status === 'PENDING').length,
    [submissions]
  );

  const displayName =
    artistProfile?.alias ||
    artistUser.alias ||
    `${artistUser.firstName || ''} ${artistUser.lastName || ''}`.trim() ||
    artistUser.login;

  const kpiCards: Array<{
    label: string;
    value: number;
    sublabel: string;
    accentColor: string;
    badgeClasses: string;
    icon: React.ReactNode;
    onClick?: () => void;
  }> = [
    {
      label: 'Mes abonnés',
      value: followersCount,
      sublabel: showEndpoints ? `/suivre/nbrFollowers` : 'Auditeurs qui vous suivent',
      accentColor: '#EA580C',
      badgeClasses: 'bg-[#EA580C]/10 text-[#EA580C] dark:bg-orange-950/60 dark:text-orange-400',
      icon: <UserCheck size={15} />,
      onClick: () => onNavigate('manage_artists'),
    },
    {
      label: 'Mes écoutes',
      value: totalArtistPlays,
      sublabel: showEndpoints ? `/stats/nbrTotalEcoute` : `${totalArtistLikes.toLocaleString()} like${totalArtistLikes > 1 ? 's' : ''} cumulé${totalArtistLikes > 1 ? 's' : ''}`,
      accentColor: '#1B499B',
      badgeClasses: 'bg-[#1B499B]/10 text-[#1B499B] dark:bg-blue-950/60 dark:text-blue-400',
      icon: <Headphones size={15} />,
      onClick: () => onNavigate('manage_songs'),
    },
    {
      label: 'Écoutes globales',
      value: totalEcouteAll,
      sublabel: showEndpoints ? '/stats/totalEcouteAll' : 'Audience Titan Tunes',
      accentColor: '#7C3AED',
      badgeClasses: 'bg-[#7C3AED]/10 text-[#7C3AED] dark:bg-violet-950/60 dark:text-violet-400',
      icon: <BarChart3 size={15} />,
    },
    {
      label: 'Artistes inscrits',
      value: totalArtistsCount,
      sublabel: 'Total sur la plateforme',
      accentColor: '#E11D48',
      badgeClasses: 'bg-[#E11D48]/10 text-[#E11D48] dark:bg-rose-950/60 dark:text-rose-400',
      icon: <Users size={15} />,
      onClick: () => onNavigate('manage_artists'),
    },
    {
      label: 'Mes albums',
      value: myAlbums.length,
      sublabel: 'Discographie publiée',
      accentColor: '#0D9488',
      badgeClasses: 'bg-[#0D9488]/10 text-[#0D9488] dark:bg-teal-950/60 dark:text-teal-400',
      icon: <Disc size={15} />,
      onClick: () => onNavigate('manage_albums'),
    },
    {
      label: 'Catégories',
      value: categoriesCount,
      sublabel: 'Genres disponibles',
      accentColor: '#D97706',
      badgeClasses: 'bg-[#D97706]/10 text-[#D97706] dark:bg-amber-950/60 dark:text-amber-400',
      icon: <Tag size={15} />,
      onClick: () => onNavigate('manage_categories'),
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Artist Studio Banner */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="h-12 w-12 rounded-xl bg-[#EA580C] text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
            {displayName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-white tracking-tight truncate">
                Espace Artiste · {displayName}
              </h2>
              <span className="px-2 py-0.5 rounded-md bg-orange-50 dark:bg-orange-950/40 text-[#EA580C] text-[11px] font-semibold">
                {artistProfile?.email || artistUser.email || 'Compte vérifié'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Suivez vos écoutes, vos abonnés et soumettez de nouveaux albums ou morceaux pour approbation administrateur.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('add_album')}
            className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition cursor-pointer flex items-center gap-1.5"
          >
            <Disc size={14} className="text-[#0D9488]" />
            <span>Soumettre un album</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('add_song')}
            className="px-3.5 py-2 rounded-lg bg-[#EA580C] hover:bg-[#c2410c] text-white text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
          >
            <Plus size={14} />
            <span>Soumettre un morceau</span>
          </button>
        </div>
      </div>

      {/* Pending info */}
      {pendingCount > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <Clock size={16} className="text-[#D97706] shrink-0" />
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {pendingCount} soumission{pendingCount > 1 ? 's' : ''} en attente de validation par l&apos;administrateur avant mise en ligne.
            </span>
          </div>
        </div>
      )}

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpiCards.map((card) => {
          const clickable = Boolean(card.onClick);
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              disabled={!clickable}
              style={{ borderTopColor: card.accentColor }}
              className={`bg-white dark:bg-[#111827] p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 border-t-[3px] text-left transition ${
                clickable
                  ? 'hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer'
                  : 'cursor-default'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span className="truncate">{card.label}</span>
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${card.badgeClasses}`}>
                  {card.icon}
                </span>
              </div>
              <div className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-2">
                {card.value.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {card.sublabel}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Split: Track Performances + Submission Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Track Listen Stats */}
        <div className="lg:col-span-7 bg-white dark:bg-[#111827] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Statistiques de mes morceaux ({mySongs.length})
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {showEndpoints
                  ? 'GET /stats/nbrTotalEcoute/{trackingIdSong} · /stats/nbrLikeForOneSong'
                  : 'Écoutes et appréciations en temps réel'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onRefreshStats();
                loadPerSongStats();
              }}
              disabled={loadingStats}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw size={12} className={loadingStats ? 'animate-spin' : ''} />
              <span>Actualiser</span>
            </button>
          </div>

          {mySongs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 space-y-2">
              <Music size={24} className="mx-auto text-slate-300" />
              <p className="font-medium text-slate-700 dark:text-slate-300">
                Aucun morceau publié sur votre profil pour le moment.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('add_song')}
                className="mt-1 px-3 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
              >
                Soumettre un premier morceau
              </button>
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
              {mySongs.map((song) => {
                const sid = song.trackingIdSong || song.trackingId || '';
                const plays = songStats[sid]?.plays ?? song.plays ?? 0;
                const likes = songStats[sid]?.likes ?? song.likes ?? 0;
                return (
                  <div
                    key={sid || song.titre}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={song.imageAlbum || '/images/titan-t.png'}
                        alt={song.titre}
                        className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0 bg-white"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/images/titan-t.png';
                        }}
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 dark:text-white truncate">
                          {song.titre}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {song.nomCategorie || song.genre || 'Titre catalogue'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 tabular-nums">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                        <Headphones size={12} className="text-[#1B499B]" />
                        {plays.toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-600 dark:text-slate-300">
                        <Heart size={12} className="text-rose-600" fill={likes > 0 ? 'currentColor' : 'none'} />
                        {likes.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => onPlaySong(song)}
                        className="w-7 h-7 rounded-md border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-[#EA580C] hover:border-[#EA580C]/40 cursor-pointer"
                        title={`Écouter ${song.titre}`}
                      >
                        <Play size={12} fill="currentColor" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Submission Status Queue */}
        <div className="lg:col-span-5 bg-white dark:bg-[#111827] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Suivi de mes demandes ({submissions.length})
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Validation requise par l&apos;administrateur avant publication
              </p>
            </div>
          </div>

          {submissions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 space-y-2">
              <Clock size={24} className="mx-auto text-slate-300" />
              <p className="font-medium text-slate-700 dark:text-slate-300">
                Aucune demande soumise récemment.
              </p>
              <p className="text-[11px] text-slate-400">
                Vos créations d&apos;albums et de morceaux apparaîtront ici avec leur statut d&apos;approbation.
              </p>
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
              {submissions.map((sub) => {
                const title = sub.type === 'ALBUM' ? sub.titreAlbum : sub.titre;
                return (
                  <div key={sub.id} className="p-3.5 space-y-1.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase shrink-0 ${
                            sub.type === 'ALBUM'
                              ? 'bg-teal-50 text-[#0D9488] dark:bg-teal-950/60 dark:text-teal-300'
                              : 'bg-blue-50 text-[#1B499B] dark:bg-blue-950/60 dark:text-blue-300'
                          }`}
                        >
                          {sub.type === 'ALBUM' ? 'Album' : 'Morceau'}
                        </span>
                        <p className="font-semibold text-slate-900 dark:text-white truncate">
                          {title}
                        </p>
                      </div>

                      {sub.status === 'PENDING' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-[#D97706] border border-amber-200 text-[10px] font-semibold shrink-0">
                          <Clock size={10} />
                          En attente
                        </span>
                      )}
                      {sub.status === 'APPROVED' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold shrink-0">
                          <CheckCircle2 size={10} />
                          Approuvé
                        </span>
                      )}
                      {sub.status === 'REJECTED' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-50 text-red-700 border border-red-200 text-[10px] font-semibold shrink-0">
                          <XCircle size={10} />
                          Refusé
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        {sub.type === 'SONG' && sub.albumTitle
                          ? `Album : ${sub.albumTitle}`
                          : sub.genre || 'Catalogue'}
                      </span>
                      <span className="tabular-nums">
                        {new Date(sub.createdAt).toLocaleDateString('fr-FR')}
                      </span>
                    </div>

                    {sub.status === 'REJECTED' && sub.rejectionReason && (
                      <p className="text-[11px] text-red-600 bg-red-50 dark:bg-red-950/30 px-2.5 py-1.5 rounded-lg border border-red-100 dark:border-red-900/50">
                        Motif : {sub.rejectionReason}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
