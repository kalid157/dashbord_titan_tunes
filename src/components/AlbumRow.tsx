import React from 'react';
import { Unlock, Lock, RotateCcw } from 'lucide-react';
import { Album } from '../types';

interface AlbumRowProps {
  album: Album;
  onSetFree: () => void;
  onSetVip: () => void;
  onReset: () => void;
  loading?: boolean;
}

export const AlbumRow: React.FC<AlbumRowProps> = ({
  album,
  onSetFree,
  onSetVip,
  onReset,
  loading = false,
}) => {
  const isFree = album.isFree === true;
  const isVip = album.isVip === true;
  const isOverridden = album.isOverridden === true;
  const order = album.order ?? 0;

  return (
    <div className="flex items-center gap-3.5 p-3 bg-white dark:bg-[#111827] rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
      <img
        src={album.imageAlbum || '/images/titan-t.png'}
        alt={album.titreAlbum}
        referrerPolicy="no-referrer"
        className="w-12 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0 bg-white"
        onError={(e) => {
          (e.target as HTMLImageElement).src = '/images/titan-t.png';
        }}
      />

      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="font-semibold text-slate-900 dark:text-white text-sm truncate">
            {album.titreAlbum}
          </span>
          {album.annee && (
            <span className="text-xs text-slate-400 font-mono tabular-nums shrink-0">
              {album.annee}
            </span>
          )}
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
          {album.nomArtiste || 'Artiste'}
        </p>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs tabular-nums">
          <span className="text-slate-600 dark:text-slate-300 font-medium">
            {order === 0 ? '1er album (plus ancien)' : `Album n°${order + 1}`}
          </span>
          <span className="text-slate-300 dark:text-slate-700">·</span>
          {isFree && (
            <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
              <Unlock size={11} />
              <span>Gratuit</span>
            </span>
          )}
          {isVip && (
            <span className="inline-flex items-center gap-1 font-medium text-rose-700 dark:text-rose-400">
              <Lock size={11} />
              <span>Premium VIP</span>
            </span>
          )}
          <span className="text-slate-300 dark:text-slate-700">·</span>
          <span className={isOverridden ? 'text-amber-700 dark:text-amber-400 font-medium' : 'text-slate-500 dark:text-slate-400'}>
            {isOverridden ? 'Forcé manuellement' : 'Règle auto'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onSetFree}
          disabled={isFree || loading}
          title="Rendre gratuit"
          className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition flex items-center gap-1 ${
            isFree
              ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-400 cursor-not-allowed'
              : 'border-emerald-600 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
          }`}
        >
          <Unlock size={12} />
          <span className="hidden sm:inline">Gratuit</span>
        </button>
        <button
          type="button"
          onClick={onSetVip}
          disabled={isVip || loading}
          title="Forcer Premium VIP"
          className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition flex items-center gap-1 ${
            isVip
              ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-400 cursor-not-allowed'
              : 'border-rose-600 bg-rose-600 hover:bg-rose-700 text-white cursor-pointer'
          }`}
        >
          <Lock size={12} />
          <span className="hidden sm:inline">VIP</span>
        </button>
        {isOverridden && (
          <button
            type="button"
            onClick={onReset}
            disabled={loading}
            title="Réinitialiser à la règle par défaut"
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition cursor-pointer flex items-center gap-1"
          >
            <RotateCcw size={12} />
            <span className="hidden md:inline">Auto</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default AlbumRow;
