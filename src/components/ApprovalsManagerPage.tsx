import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  Disc,
  Music,
  Play,
  RefreshCw,
  AlertCircle,
  UserCheck,
  X,
} from 'lucide-react';
import { PendingSubmission, Song, SubmissionStatus } from '../types';
import { approvalService } from '../services/approvalService';

interface ApprovalsManagerPageProps {
  onBack: () => void;
  submissions: PendingSubmission[];
  adminLogin: string;
  onRefresh: () => Promise<void> | void;
  onPlaySong?: (song: Song) => void;
}

export const ApprovalsManagerPage: React.FC<ApprovalsManagerPageProps> = ({
  onBack,
  submissions,
  adminLogin,
  onRefresh,
  onPlaySong,
}) => {
  const [filter, setFilter] = useState<'ALL' | SubmissionStatus>('PENDING');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PendingSubmission | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const counts = useMemo(() => {
    return {
      PENDING: submissions.filter((s) => s.status === 'PENDING').length,
      APPROVED: submissions.filter((s) => s.status === 'APPROVED').length,
      REJECTED: submissions.filter((s) => s.status === 'REJECTED').length,
      ALL: submissions.length,
    };
  }, [submissions]);

  const filtered = useMemo(() => {
    if (filter === 'ALL') return submissions;
    return submissions.filter((s) => s.status === filter);
  }, [submissions, filter]);

  const handleApprove = async (sub: PendingSubmission) => {
    setProcessingId(sub.id);
    setFeedback(null);
    try {
      const res = await approvalService.approveSubmission(sub.id, adminLogin);
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) {
        await onRefresh();
      }
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Erreur lors de la validation.',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setProcessingId(rejectTarget.id);
    setFeedback(null);
    try {
      const res = await approvalService.rejectSubmission(
        rejectTarget.id,
        adminLogin,
        rejectReason.trim()
      );
      setFeedback({ ok: res.success, text: res.message });
      setRejectTarget(null);
      setRejectReason('');
      await onRefresh();
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Erreur lors du refus.',
      });
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-5 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-sm font-medium cursor-pointer"
          >
            <ArrowLeft size={17} />
            <span>Retour</span>
          </button>
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Validations des publications artistes
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Approuvez ou refusez les albums et morceaux soumis par les artistes avant leur mise en ligne sur Swagger.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRefresh()}
          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw size={13} />
          <span>Actualiser</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle size={15} className="text-red-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: 'PENDING', label: `En attente (${counts.PENDING})` },
            { key: 'APPROVED', label: `Approuvées (${counts.APPROVED})` },
            { key: 'REJECTED', label: `Refusées (${counts.REJECTED})` },
            { key: 'ALL', label: `Toutes (${counts.ALL})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              filter === tab.key
                ? 'bg-slate-900 dark:bg-[#EA580C] text-white'
                : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Submissions List */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
          <Clock size={26} className="mx-auto text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Aucune demande dans cette catégorie
          </p>
          <p className="text-xs text-slate-500">
            Les albums et morceaux soumis depuis un portail artiste apparaîtront ici.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((sub) => {
            const isAlbum = sub.type === 'ALBUM';
            const title = isAlbum ? sub.titreAlbum : sub.titre;
            const busy = processingId === sub.id;

            return (
              <div
                key={sub.id}
                className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <img
                    src={sub.imageAlbum || '/images/titan-t.png'}
                    alt={title || 'Visuel'}
                    className="w-16 h-16 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0 bg-white"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/titan-t.png';
                    }}
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                          isAlbum
                            ? 'bg-teal-50 text-[#0D9488] dark:bg-teal-950/60 dark:text-teal-300'
                            : 'bg-blue-50 text-[#1B499B] dark:bg-blue-950/60 dark:text-blue-300'
                        }`}
                      >
                        {isAlbum ? <Disc size={11} /> : <Music size={11} />}
                        <span>{isAlbum ? 'Nouvel album' : 'Nouveau morceau'}</span>
                      </span>

                      {sub.status === 'PENDING' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-[#D97706] border border-amber-200 text-[10px] font-semibold">
                          <Clock size={10} /> En attente
                        </span>
                      )}
                      {sub.status === 'APPROVED' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                          <CheckCircle2 size={10} /> Publié
                        </span>
                      )}
                      {sub.status === 'REJECTED' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 text-[10px] font-semibold">
                          <XCircle size={10} /> Refusé
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                      {title}
                    </h3>

                    <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <UserCheck size={12} className="text-[#EA580C] shrink-0" />
                      <span className="font-medium truncate">{sub.artistName}</span>
                      {sub.artistEmail && (
                        <span className="text-slate-400 truncate">({sub.artistEmail})</span>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5 pt-0.5">
                      {isAlbum ? (
                        <p>
                          Genre : {sub.genre || 'Afrobeats'} · Année {sub.annee || new Date().getFullYear()}
                        </p>
                      ) : (
                        <>
                          <p>
                            Album : {sub.albumTitle || sub.albumTrackingId} · Catégorie :{' '}
                            {sub.nomCategorie || sub.categorieTrackingId}
                          </p>
                          {sub.audio && (
                            <p className="font-mono text-[10px] truncate text-slate-400">
                              {sub.audio}
                            </p>
                          )}
                        </>
                      )}
                      <p className="text-[10px] text-slate-400">
                        Soumis le {new Date(sub.createdAt).toLocaleString('fr-FR')}
                      </p>
                    </div>

                    {sub.status === 'REJECTED' && sub.rejectionReason && (
                      <p className="text-[11px] text-red-600 bg-red-50 dark:bg-red-950/30 px-2.5 py-1 rounded border border-red-100 dark:border-red-900/50">
                        Motif : {sub.rejectionReason}
                      </p>
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  {!isAlbum && sub.audio && onPlaySong ? (
                    <button
                      type="button"
                      onClick={() =>
                        onPlaySong({
                          trackingIdSong: `preview_${sub.id}`,
                          titre: sub.titre || 'Extrait soumis',
                          artiste: sub.artistName,
                          audio: sub.audio || '',
                          imageAlbum: sub.imageAlbum || '/images/titan-t.png',
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play size={12} fill="currentColor" className="text-[#EA580C]" />
                      <span>Écouter l&apos;extrait</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-400 font-mono">
                      {sub.publishedTrackingId ? `ID : ${sub.publishedTrackingId.slice(0, 14)}...` : ''}
                    </span>
                  )}

                  {sub.status === 'PENDING' && (
                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setRejectTarget(sub);
                          setRejectReason('');
                        }}
                        className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <XCircle size={13} />
                        <span>Refuser</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleApprove(sub)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0D9488] hover:bg-[#0f766e] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {busy ? (
                          <RefreshCw size={13} className="animate-spin" />
                        ) : (
                          <CheckCircle2 size={13} />
                        )}
                        <span>Approuver &amp; publier</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Refuser la soumission
                </h3>
                <p className="text-xs text-slate-500">
                  {rejectTarget.type === 'ALBUM' ? rejectTarget.titreAlbum : rejectTarget.titre} ·{' '}
                  {rejectTarget.artistName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleConfirmReject} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Motif du refus (optionnel)
                </label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  rows={3}
                  placeholder="Ex: Lien audio inaccessible ou pochette non conforme..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white outline-none focus:border-[#E11D48]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={Boolean(processingId)}
                  className="px-4 py-2 rounded-lg bg-[#E11D48] hover:bg-[#be123c] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Confirmer le refus
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
