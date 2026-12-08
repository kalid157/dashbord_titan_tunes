import React, { useEffect, useState } from 'react';
import { songService } from '../services/songService';
import SongRow from '../components/SongRow';
import Toast from '../components/Toast';
import { Song } from '../types';
import { ArrowLeft, RefreshCw, ArrowUpDown, Mic2, Unlock, Lock, Search, AlertCircle } from 'lucide-react';

interface SongManagerProps {
  onBack?: () => void;
  onPlaySong: (song: Song) => void;
  onRefreshGlobal?: () => void;
}

export const SongManager: React.FC<SongManagerProps> = ({ onBack, onPlaySong, onRefreshGlobal }) => {
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'FREE' | 'VIP' | 'OVERRIDDEN'>('ALL');
  const [sortOrder, setSortOrder] = useState<'OLD_FIRST' | 'NEW_FIRST'>('OLD_FIRST');
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type?: 'success' | 'error' | 'warning' | 'info' } | null>(null);

  useEffect(() => {
    loadSongs();
  }, []);

  const loadSongs = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await songService.getAll();
      setSongs(data);
      if (onRefreshGlobal) onRefreshGlobal();
    } catch (err: any) {
      setError(err.message || 'Impossible de charger les morceaux');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    setToast({ message, type });
  };

  const handleSetFree = async (song: Song) => {
    const tid = song.trackingIdSong || song.trackingId || '';
    try {
      setActionLoading(true);
      await songService.setFree(tid);
      await loadSongs();
      showToast(`"${song.titre}" : Forcé Gratuit`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Erreur lors de la mise à jour', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSetVip = async (song: Song) => {
    const tid = song.trackingIdSong || song.trackingId || '';
    try {
      setActionLoading(true);
      await songService.setVip(tid);
      await loadSongs();
      showToast(`"${song.titre}" : Forcé Premium VIP`, 'warning');
    } catch (err: any) {
      showToast(err.message || 'Erreur lors de la mise à jour', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReset = async (song: Song) => {
    const tid = song.trackingIdSong || song.trackingId || '';
    try {
      setActionLoading(true);
      await songService.reset(tid);
      await loadSongs();
      showToast(`"${song.titre}" : Règle par défaut (Auto)`, 'info');
    } catch (err: any) {
      showToast(err.message || 'Erreur lors du reset', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const grouped = songs.reduce((acc: Record<string, Song[]>, song) => {
    const key = (song.artiste || 'Artiste Inconnu').trim();
    if (!acc[key]) acc[key] = [];
    acc[key].push(song);
    return acc;
  }, {});

  const filteredGrouped = Object.entries(grouped).reduce(
    (acc: Record<string, Song[]>, [artist, artistSongs]) => {
      const q = search.toLowerCase();
      const matched = artistSongs.filter((s) => {
        const matchesQuery =
          s.titre.toLowerCase().includes(q) ||
          artist.toLowerCase().includes(q);

        if (!matchesQuery) return false;

        if (statusFilter === 'FREE') return s.isFree === true;
        if (statusFilter === 'VIP') return s.isVip === true;
        if (statusFilter === 'OVERRIDDEN') return s.isOverridden === true;
        return true;
      });

      matched.sort((a, b) => {
        const orderA = a.order ?? 0;
        const orderB = b.order ?? 0;
        return sortOrder === 'OLD_FIRST' ? orderA - orderB : orderB - orderA;
      });

      if (matched.length > 0) acc[artist] = matched;
      return acc;
    },
    {}
  );

  const stats = {
    total: songs.length,
    free: songs.filter((s) => s.isFree).length,
    vip: songs.filter((s) => s.isVip).length,
    overridden: songs.filter((s) => s.isOverridden).length,
  };

  return (
    <div className="pb-10 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-start gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="p-2 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 hover:bg-slate-50 transition cursor-pointer shrink-0"
              title="Retour"
            >
              <ArrowLeft size={16} />
            </button>
          )}
          <div>
            <h1 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <Mic2 size={18} className="text-[#1B499B] shrink-0" />
              <span>Accès des morceaux (Gratuit &amp; VIP)</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Par défaut, le premier morceau de chaque artiste est gratuit et les titres suivants sont verrouillés Premium VIP. Vous pouvez modifier chaque titre manuellement.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadSongs}
          disabled={loading}
          className="self-start sm:self-auto px-3.5 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-black text-white text-xs font-medium rounded-lg transition flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>Actualiser</span>
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total morceaux" value={stats.total} />
        <StatCard label="Gratuits" value={stats.free} icon={<Unlock size={14} className="text-emerald-600" />} />
        <StatCard label="Premium VIP" value={stats.vip} icon={<Lock size={14} className="text-rose-600" />} />
        <StatCard label="Forcés manuellement" value={stats.overridden} />
      </div>

      {/* Search, Filter & Sort Bar */}
      <div className="space-y-3 bg-white dark:bg-[#111827] p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher un titre ou un artiste..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs sm:text-sm focus:outline-none focus:border-[#1B499B] bg-slate-50/70 dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          </div>
          <button
            type="button"
            onClick={() => setSortOrder((prev) => (prev === 'OLD_FIRST' ? 'NEW_FIRST' : 'OLD_FIRST'))}
            className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
          >
            <ArrowUpDown size={13} className="text-slate-500" />
            <span>
              {sortOrder === 'OLD_FIRST' ? 'Ancien d’abord (1er gratuit)' : 'Récents d’abord'}
            </span>
          </button>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-lg text-xs">
          {[
            { key: 'ALL' as const, label: `Tous (${stats.total})` },
            { key: 'FREE' as const, label: `Gratuits (${stats.free})` },
            { key: 'VIP' as const, label: `Premium VIP (${stats.vip})` },
            { key: 'OVERRIDDEN' as const, label: `Forcés (${stats.overridden})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-md font-medium tabular-nums transition cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="text-center py-14 text-slate-500">
          <div className="inline-block animate-spin rounded-full h-7 w-7 border-2 border-slate-400 border-t-slate-900" />
          <p className="mt-3 text-xs font-medium">Chargement des morceaux...</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3.5 rounded-xl flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-xs font-medium">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={loadSongs}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* List */}
      {!loading && !error && (
        <div className="space-y-4">
          {Object.entries(filteredGrouped).map(([artist, artistSongs]) => (
            <div
              key={artist}
              className="bg-white dark:bg-[#111827] p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-baseline gap-2.5">
                  <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {artist}
                  </h2>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {artistSongs.length} morceau{artistSongs.length > 1 ? 'x' : ''}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 hidden sm:inline">
                  {sortOrder === 'OLD_FIRST' ? 'Du plus ancien au plus récent' : 'Du plus récent au plus ancien'}
                </span>
              </div>

              <div className="space-y-2">
                {artistSongs.map((song) => (
                  <SongRow
                    key={song.trackingIdSong || song.trackingId}
                    song={song}
                    loading={actionLoading}
                    onPlay={onPlaySong}
                    onSetFree={() => handleSetFree(song)}
                    onSetVip={() => handleSetVip(song)}
                    onReset={() => handleReset(song)}
                  />
                ))}
              </div>
            </div>
          ))}

          {Object.keys(filteredGrouped).length === 0 && (
            <div className="text-center py-12 bg-white dark:bg-[#111827] rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-500 space-y-2">
              <Search size={26} className="mx-auto text-slate-300" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Aucun morceau trouvé</p>
              <p className="text-xs text-slate-400">
                Modifiez votre recherche ou réinitialisez les filtres.
              </p>
            </div>
          )}
        </div>
      )}

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

const StatCard = ({ label, value, icon }: { label: string; value: number; icon?: React.ReactNode }) => (
  <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 rounded-xl">
    <div className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center justify-between gap-1">
      <span>{label}</span>
      {icon}
    </div>
    <div className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
      {value.toLocaleString()}
    </div>
  </div>
);

export default SongManager;
