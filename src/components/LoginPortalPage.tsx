import React, { useState } from 'react';
import { Lock, User, Eye, EyeOff, AlertCircle, Loader2, Sun, Moon, ArrowRight, ShieldCheck } from 'lucide-react';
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
    <div className="min-h-screen bg-[#F8F9FA] text-gray-900 flex flex-col justify-between p-4 sm:p-6 transition-colors selection:bg-[#FF8A00]/20 selection:text-black">
      {/* Top Bar with Theme Toggle */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between pt-1">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#FFFFFF] border border-gray-200 p-1 flex items-center justify-center shadow-2xs">
            <img
              src="/assets/aistudio/titan-t_5e7aeea7.png"
              alt="Titan Tunes"
              className="w-full h-full object-contain"
            />
          </div>
          <span className="font-extrabold text-xs tracking-wider uppercase text-[#1B499B] dark:text-blue-400">
            Titan Tunes
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 transition flex items-center gap-1.5 cursor-pointer shadow-2xs text-xs font-semibold text-gray-700"
          title={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
        >
          {theme === 'dark' ? (
            <>
              <Sun size={14} className="text-amber-400" />
              <span>Clair</span>
            </>
          ) : (
            <>
              <Moon size={14} className="text-[#1B499B]" />
              <span>Sombre</span>
            </>
          )}
        </button>
      </div>

      {/* Centered Login Portal Card */}
      <div className="w-full max-w-md mx-auto my-8">
        <div className="bg-white rounded-3xl border border-gray-200 shadow-xl overflow-hidden">
          {/* Split Solid Titan Blue & Orange Top Bar */}
          <div className="h-2 w-full flex">
            <div className="w-2/3 bg-[#1B499B]" />
            <div className="w-1/3 bg-[#FF8A00]" />
          </div>

          <div className="p-7 sm:p-9">
            {/* Titan Emblem & Title */}
            <div className="flex flex-col items-center text-center mb-7">
              <div className="relative mb-4">
                <div className="w-24 h-24 rounded-full bg-[#FFFFFF] border-4 border-[#1B499B]/15 p-3 flex items-center justify-center shadow-md">
                  <img
                    src="/assets/aistudio/titan-t_5e7aeea7.png"
                    alt="Logo Titan Tunes"
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#FF8A00] text-white flex items-center justify-center shadow-sm border-2 border-white">
                  <ShieldCheck size={15} />
                </span>
              </div>

              <h1 className="text-2xl font-black tracking-tight text-gray-900">
                TITAN <span className="text-[#FF8A00]">TUNES</span>
              </h1>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#1B499B] dark:text-blue-400 mt-1">
                Portail d&apos;administration
              </p>
              <p className="text-xs text-gray-500 mt-2 max-w-xs">
                Connectez-vous pour gérer le catalogue musical, les artistes et la diffusion mobile.
              </p>
            </div>

            {/* Error Alert */}
            {errorMessage && (
              <div
                role="alert"
                className="mb-5 p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2.5"
              >
                <AlertCircle size={16} className="text-red-600 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-login"
                  className="block text-xs font-bold text-gray-700 mb-1.5"
                >
                  Identifiant
                </label>
                <div className="relative">
                  <User
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#1B499B] dark:text-blue-400 pointer-events-none"
                  />
                  <input
                    id="admin-login"
                    name="login"
                    type="text"
                    autoComplete="username"
                    autoFocus
                    value={login}
                    onChange={(e) => setLogin(e.target.value)}
                    placeholder="Entrez votre identifiant"
                    disabled={isSubmitting}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1B499B]/30 focus:border-[#1B499B] transition"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-bold text-gray-700 mb-1.5"
                >
                  Mot de passe
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#FF8A00] pointer-events-none"
                  />
                  <input
                    id="admin-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Entrez votre mot de passe"
                    disabled={isSubmitting}
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#FF8A00]/30 focus:border-[#FF8A00] transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1 cursor-pointer"
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 py-3 px-4 rounded-xl bg-[#1B499B] hover:bg-[#153a7d] disabled:opacity-60 text-white font-bold text-sm shadow-md shadow-[#1B499B]/20 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    <span>Connexion en cours...</span>
                  </>
                ) : (
                  <>
                    <span>Se connecter au studio</span>
                    <ArrowRight size={17} className="text-[#FF8A00]" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Minimal Footer */}
      <footer className="text-center text-[11px] text-gray-400 pb-2">
        Titan Tunes Studio &amp; Catalogue — Accès réservé aux administrateurs
      </footer>
    </div>
  );
};
