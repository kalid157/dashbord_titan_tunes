import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Newspaper,
  Save,
  RefreshCw,
  RotateCcw,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Clock,
  Disc,
} from 'lucide-react';
import { api } from '../services/api';
import { Album, Artist, HomeConfig } from '../types';

interface NewsPageProps {
  onBack: () => void;
  albums?: Album[];
  artists?: Artist[];
  showEndpoints?: boolean;
  onSaved?: (message: string) => void;
}

const EMPTY_CONFIG: HomeConfig = {
  backgroundImageUrl: '',
  featuredTitle: '',
  featuredSubtitle: '',
  featuredArtist: '',
  featuredImageUrl: '',
};

const DEFAULT_HOME_CONFIG: HomeConfig = {
  backgroundImageUrl: '',
  featuredTitle: 'Happier Than Ever',
  featuredSubtitle: 'New Album',
  featuredArtist: 'Billie Eilish',
  featuredImageUrl: '',
};

export const NewsPage: React.FC<NewsPageProps> = ({
  onBack,
  albums = [],
  artists = [],
  showEndpoints = false,
  onSaved,
}) => {
  const [config, setConfig] = useState<HomeConfig>(EMPTY_CONFIG);
  const [initialSnapshot, setInitialSnapshot] = useState<HomeConfig>(EMPTY_CONFIG);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [featuredImgError, setFeaturedImgError] = useState(false);
  const [bgImgError, setBgImgError] = useState(false);
  const [selectedAlbumId, setSelectedAlbumId] = useState('');

  const loadConfig = useCallback(async () => {
    setIsLoading(true);
    setFeedback(null);
    try {
      const data = await api.getHomeConfig();
      setConfig(data);
      setInitialSnapshot(data);
      setFeaturedImgError(false);
      setBgImgError(false);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erreur lors du chargement de la configuration',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'featuredImageUrl') setFeaturedImgError(false);
    if (name === 'backgroundImageUrl') setBgImgError(false);
    setConfig((prev) => ({ ...prev, [name]: value }));
  };

  const handleApplyAlbum = (albumId: string) => {
    setSelectedAlbumId(albumId);
    if (!albumId) return;
    const alb = albums.find(
      (a) => (a.trackingId || a.trackingIdAlbum) === albumId
    );
    if (!alb) return;
    const matchedArtist = artists.find(
      (art) => art.trackingId === alb.artisteTrackingId
    );
    const artistName =
      alb.nomArtiste ||
      matchedArtist?.alias ||
      (matchedArtist ? `${matchedArtist.firstName} ${matchedArtist.lastName}`.trim() : '') ||
      config.featuredArtist;

    setFeaturedImgError(false);
    setConfig((prev) => ({
      ...prev,
      featuredTitle: alb.titreAlbum || prev.featuredTitle,
      featuredSubtitle: prev.featuredSubtitle || 'Nouvel Album',
      featuredArtist: artistName,
      featuredImageUrl: alb.imageAlbum || prev.featuredImageUrl,
    }));
  };

  const [isResetting, setIsResetting] = useState(false);

  const handleDiscardChanges = () => {
    setConfig(initialSnapshot);
    setSelectedAlbumId('');
    setFeaturedImgError(false);
    setBgImgError(false);
    setFeedback(null);
  };

  const handleReset = async () => {
    setIsResetting(true);
    setFeedback(null);
    setSelectedAlbumId('');
    setFeaturedImgError(false);
    setBgImgError(false);
    try {
      const resetPayload: HomeConfig = {
        ...DEFAULT_HOME_CONFIG,
        ...(typeof config.id === 'number' ? { id: config.id } : {}),
      };
      const res = await api.updateHomeConfig(resetPayload);
      setConfig(res.config);
      setInitialSnapshot(res.config);
      const msg = 'Configuration rétablie aux valeurs par défaut.';
      setFeedback({ type: 'success', text: msg });
      if (onSaved) onSaved(msg);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erreur lors de la réinitialisation',
      });
    } finally {
      setIsResetting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);
    try {
      const res = await api.updateHomeConfig(config);
      setConfig(res.config);
      setInitialSnapshot(res.config);
      setFeedback({
        type: 'success',
        text: res.message,
      });
      if (onSaved) onSaved(res.message);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erreur lors de la mise à jour',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const hasUnsavedChanges =
    config.backgroundImageUrl !== initialSnapshot.backgroundImageUrl ||
    config.featuredTitle !== initialSnapshot.featuredTitle ||
    config.featuredSubtitle !== initialSnapshot.featuredSubtitle ||
    config.featuredArtist !== initialSnapshot.featuredArtist ||
    config.featuredImageUrl !== initialSnapshot.featuredImageUrl;

  const formattedUpdatedAt = config.updatedAt
    ? new Date(config.updatedAt).toLocaleString('fr-FR', {
        dateStyle: 'short',
        timeStyle: 'short',
      })
    : null;

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-200">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-200">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:text-black hover:bg-gray-50 font-medium text-xs transition cursor-pointer shrink-0"
          >
            <ArrowLeft size={15} />
            <span>Retour</span>
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Newspaper size={18} className="text-[#FF8A00] shrink-0" />
              <h2 className="text-base md:text-lg font-bold text-gray-900 tracking-tight truncate">
                News · Page d&apos;Accueil Mobile
              </h2>
            </div>
            <p className="text-xs text-gray-500 truncate">
              Configurez la bannière à la une et l&apos;image de fond affichées sur l&apos;application Flutter
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {showEndpoints && (
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-mono text-[11px] font-semibold">
              GET / PUT /home/config
            </span>
          )}
          <button
            type="button"
            onClick={loadConfig}
            disabled={isLoading || isSaving}
            className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs font-semibold animate-in fade-in duration-150 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-red-50 text-red-800 border-red-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle size={16} className="text-red-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Configuration Form */}
      <div className="max-w-3xl bg-white rounded-2xl border border-gray-200 p-5 md:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Paramètres de la bannière &amp; de l&apos;accueil
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Les modifications sont immédiatement visibles par les utilisateurs mobiles.
              </p>
            </div>
            {formattedUpdatedAt && (
              <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-gray-500 bg-gray-50 px-2.5 py-1 rounded-md border border-gray-200">
                <Clock size={12} className="text-gray-400" />
                <span>MàJ : {formattedUpdatedAt}</span>
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="space-y-1.5">
                  <div className="h-3.5 w-36 bg-gray-100 rounded animate-pulse" />
                  <div className="h-10 w-full bg-gray-100 rounded-xl animate-pulse" />
                </div>
              ))}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Optional Quick-fill from existing Album */}
              {albums.length > 0 && (
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 shrink-0">
                    <Disc size={14} className="text-[#FF8A00]" />
                    <span>Pré-remplir depuis un album :</span>
                  </div>
                  <select
                    value={selectedAlbumId}
                    onChange={(e) => handleApplyAlbum(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs text-gray-800 outline-none focus:border-[#FF8A00]"
                  >
                    <option value="">Choisir un album du catalogue...</option>
                    {albums.map((alb) => {
                      const id = alb.trackingId || alb.trackingIdAlbum;
                      return (
                        <option key={id} value={id}>
                          {alb.titreAlbum} {alb.nomArtiste ? `— ${alb.nomArtiste}` : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              {/* Banner Text Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Sous-titre de la bannière
                    {showEndpoints && (
                      <span className="ml-1.5 font-mono text-[10px] text-gray-400">
                        featuredSubtitle
                      </span>
                    )}
                  </label>
                  <input
                    type="text"
                    name="featuredSubtitle"
                    value={config.featuredSubtitle}
                    onChange={handleChange}
                    placeholder="Ex: New Album, Sortie Exclusive"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 outline-none focus:border-[#FF8A00] transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Nom de l&apos;artiste
                    {showEndpoints && (
                      <span className="ml-1.5 font-mono text-[10px] text-gray-400">
                        featuredArtist
                      </span>
                    )}
                  </label>
                  <input
                    type="text"
                    name="featuredArtist"
                    value={config.featuredArtist}
                    onChange={handleChange}
                    placeholder="Ex: Billie Eilish, Fally Ipupa"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 outline-none focus:border-[#FF8A00] transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Titre principal de la bannière
                  {showEndpoints && (
                    <span className="ml-1.5 font-mono text-[10px] text-gray-400">
                      featuredTitle
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  name="featuredTitle"
                  value={config.featuredTitle}
                  onChange={handleChange}
                  placeholder="Ex: Happier Than Ever"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-900 outline-none focus:border-[#FF8A00] transition"
                />
              </div>

              {/* Featured Image URL */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-gray-700">
                    Image de l&apos;artiste sur la bannière (URL)
                    {showEndpoints && (
                      <span className="ml-1.5 font-mono text-[10px] text-gray-400">
                        featuredImageUrl
                      </span>
                    )}
                  </label>
                  {config.featuredImageUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setFeaturedImgError(false);
                        setConfig((prev) => ({ ...prev, featuredImageUrl: '' }));
                      }}
                      className="text-[11px] text-gray-400 hover:text-red-600 flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 size={11} />
                      <span>Effacer</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-11 h-11 rounded-xl border border-gray-200 bg-[#2452A6] flex items-center justify-center overflow-hidden shrink-0">
                    {config.featuredImageUrl && !featuredImgError ? (
                      <img
                        src={config.featuredImageUrl}
                        alt="Artiste"
                        className="w-full h-full object-cover"
                        onError={() => setFeaturedImgError(true)}
                      />
                    ) : (
                      <ImageIcon size={18} className="text-white/70" />
                    )}
                  </div>
                  <input
                    type="url"
                    name="featuredImageUrl"
                    value={config.featuredImageUrl}
                    onChange={handleChange}
                    placeholder="https://.../artiste.png"
                    className="flex-1 px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-xs font-mono text-gray-900 outline-none focus:border-[#FF8A00] transition"
                  />
                </div>
              </div>

              {/* Background Image URL (Get Started) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-gray-700">
                    Image de fond (Écran Get Started)
                    {showEndpoints && (
                      <span className="ml-1.5 font-mono text-[10px] text-gray-400">
                        backgroundImageUrl
                      </span>
                    )}
                  </label>
                  {config.backgroundImageUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setBgImgError(false);
                        setConfig((prev) => ({ ...prev, backgroundImageUrl: '' }));
                      }}
                      className="text-[11px] text-gray-400 hover:text-red-600 flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 size={11} />
                      <span>Effacer</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-11 h-11 rounded-xl border border-gray-200 bg-gray-900 flex items-center justify-center overflow-hidden shrink-0">
                    {config.backgroundImageUrl && !bgImgError ? (
                      <img
                        src={config.backgroundImageUrl}
                        alt="Fond Get Started"
                        className="w-full h-full object-cover"
                        onError={() => setBgImgError(true)}
                      />
                    ) : (
                      <ImageIcon size={18} className="text-gray-500" />
                    )}
                  </div>
                  <input
                    type="url"
                    name="backgroundImageUrl"
                    value={config.backgroundImageUrl}
                    onChange={handleChange}
                    placeholder="https://.../background.jpg"
                    className="flex-1 px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-xs font-mono text-gray-900 outline-none focus:border-[#FF8A00] transition"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={isSaving || isResetting}
                    className="px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 text-xs font-semibold text-gray-700 flex items-center gap-1.5 transition cursor-pointer"
                    title="Rétablir les valeurs par défaut"
                  >
                    <RotateCcw size={14} className={isResetting ? 'animate-spin' : ''} />
                    <span>{isResetting ? 'Rétablissement...' : 'Rétablir'}</span>
                  </button>

                  {hasUnsavedChanges && (
                    <button
                      type="button"
                      onClick={handleDiscardChanges}
                      disabled={isSaving || isResetting}
                      className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 disabled:opacity-40 text-xs font-medium text-gray-600 transition cursor-pointer"
                    >
                      Annuler
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSaving || isResetting}
                  className="px-5 py-2.5 rounded-xl bg-[#FF8A00] hover:bg-[#e57c00] disabled:opacity-60 text-white text-xs font-bold flex items-center gap-2 transition cursor-pointer shadow-xs"
                >
                  {isSaving ? (
                    <RefreshCw size={14} className="animate-spin" />
                  ) : (
                    <Save size={14} />
                  )}
                  <span>
                    {isSaving ? 'Enregistrement...' : 'Enregistrer la configuration'}
                  </span>
                </button>
              </div>
            </form>
          )}
      </div>
    </div>
  );
};
