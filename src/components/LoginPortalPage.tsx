import React, { useState } from 'react';
import { Lock, User, Eye, EyeOff, AlertCircle, Loader2, Sun, Moon, ArrowRight } from 'lucide-react';
import { AdminUser, loginAdmin } from '../services/authSession';

interface LoginPortalPageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onLoginSuccess: (user: AdminUser) => void;
}

export const LoginPortalPage: React.FC<LoginPortalPageProps> = ({
  theme,
  onToggleTheme,
  onLoginSuccess,
}) => {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!login.trim() || !password) {
      setErrorMessage('Veuillez saisir votre identifiant et votre mot de passe.');
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await loginAdmin(login.trim(), password);
      onLoginSuccess(user);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Identifiant ou mot de passe incorrect.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-900 flex flex-col justify-between p-4 sm:p-6 transition-colors selection:bg-[#FF8A00]/20 selection:text-slate-900">
      {/* Minimal Top Bar */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between pt-1">
        <div className="flex items-center gap-2.5">
          <img
            src="/images/titan-t.png"
            alt="Titan Tunes"
            className="w-7 h-7 object-contain"
          />
          <span className="font-display font-bold text-sm tracking-tight text-slate-900">
            Titan Tunes
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition flex items-center gap-1.5 cursor-pointer text-xs font-medium text-slate-700"
          title={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
        >
          {theme === 'dark' ? (
            <>
              <Sun size={14} className="text-amber-500" />
              <span>Clair</span>
            </>
          ) : (
            <>
              <Moon size={14} className="text-slate-600" />
              <span>Sombre</span>
            </>
          )}
        </button>
      </div>

      {/* Centered Editorial Sign-In Panel */}
      <div className="w-full max-w-[400px] mx-auto my-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="h-1 w-full flex">
            <div className="w-2/3 bg-[#1B499B]" />
            <div className="w-1/3 bg-[#FF8A00]" />
          </div>

          <div className="p-6 sm:p-8">
            <div className="mb-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-xl bg-slate-50 border border-slate-200 p-2 flex items-center justify-center shrink-0">
                  <img
                    src="/images/titan-t.png"
                    alt="Titan Tunes"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <h1 className="font-display text-lg font-bold tracking-tight text-slate-900">
                    Titan Tunes
                  </h1>
                  <p className="text-xs text-slate-500">
                    Portail Administrateur &amp; Artiste
                  </p>
                </div>
              </div>

              <h2 className="font-display text-xl font-semibold text-slate-900 tracking-tight">
                Connexion
              </h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Connectez-vous en tant qu&apos;administrateur ou avec vos identifiants artiste pour accéder au studio et aux statistiques.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2"
              >
                <AlertCircle size={15} className="text-red-600 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-login"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Identifiant ou e-mail
                </label>
                <div className="relative">
                  <User
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    id="admin-login"
                    name="login"
                    type="text"
                    autoComplete="username"
                    autoFocus
                    value={login}
                    onChange={(e) => setLogin(e.target.value)}
                    placeholder="Identifiant admin ou e-mail artiste"
                    disabled={isSubmitting}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1B499B]/20 focus:border-[#1B499B] transition"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Mot de passe
                </label>
                <div className="relative">
                  <Lock
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    id="admin-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Votre mot de passe"
                    disabled={isSubmitting}
                    className="w-full pl-9 pr-10 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1B499B]/20 focus:border-[#1B499B] transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 py-2.5 px-4 rounded-lg bg-[#1B499B] hover:bg-[#153a7d] disabled:opacity-60 text-white font-semibold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Connexion...</span>
                  </>
                ) : (
                  <>
                    <span>Se connecter</span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>

      <footer className="text-center text-xs text-slate-400 pb-2">
        Titan Tunes — Gestion éditoriale et catalogue
      </footer>
    </div>
  );
};
