import React from 'react';
import {
  Music,
  Disc,
  UserCheck,
  Tag,
  ListMusic,
  BellRing,
  Terminal,
  Radio,
  ChevronRight,
  Eye,
  EyeOff,
  Smartphone,
  Monitor,
  X,
  Newspaper,
  LogOut,
  Mic2,
  LayoutDashboard,
  SlidersHorizontal,
  CheckCircle2,
} from 'lucide-react';
import { AdminRoute, DashboardStats, BackendConfig, PortalRole } from '../types';

interface SidebarProps {
  currentRoute: AdminRoute;
  onNavigate: (route: AdminRoute) => void;
  stats: DashboardStats;
  backendConfig: BackendConfig;
  onOpenSwaggerSettings: () => void;
  showEndpoints: boolean;
  onToggleShowEndpoints: (val: boolean) => void;
  isMobileFrame: boolean;
  onToggleMobileFrame: (val: boolean) => void;
  isMobileDrawerOpen: boolean;
  onCloseMobileDrawer: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  adminLogin?: string;
  userRole?: PortalRole;
  pendingApprovalsCount?: number;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentRoute,
  onNavigate,
  stats,
  backendConfig,
  onOpenSwaggerSettings,
  showEndpoints,
  onToggleShowEndpoints,
  isMobileFrame,
  onToggleMobileFrame,
  isMobileDrawerOpen,
  onCloseMobileDrawer,
  adminLogin,
  userRole = 'ADMIN',
  pendingApprovalsCount = 0,
  onLogout,
}) => {
  const isArtist = userRole === 'ARTIST';

  const adminNavItems = [
    {
      route: 'dashboard' as AdminRoute,
      label: 'Tableau de bord',
      icon: LayoutDashboard,
      count: undefined,
    },
    {
      route: 'approvals' as AdminRoute,
      label: 'Validations',
      icon: CheckCircle2,
      count: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
    },
    {
      route: 'manage_songs' as AdminRoute,
      label: 'Morceaux',
      icon: Music,
      count: stats.songsCount,
    },
    {
      route: 'manage_albums' as AdminRoute,
      label: 'Albums',
      icon: Disc,
      count: stats.albumsCount,
    },
    {
      route: 'manage_artists' as AdminRoute,
      label: 'Artistes',
      icon: UserCheck,
      count: stats.artistsCount,
    },
    {
      route: 'manage_categories' as AdminRoute,
      label: 'Catégories',
      icon: Tag,
      count: stats.categoriesCount,
    },
    {
      route: 'manage_playlists' as AdminRoute,
      label: 'Playlists',
      icon: ListMusic,
      count: stats.playlistsCount,
    },
    {
      route: 'notification' as AdminRoute,
      label: 'Diffusions',
      icon: BellRing,
      count: stats.notificationsCount,
    },
    {
      route: 'news' as AdminRoute,
      label: 'Actualités',
      icon: Newspaper,
      count: undefined,
    },
  ];

  const artistNavItems = [
    {
      route: 'dashboard' as AdminRoute,
      label: 'Tableau de bord',
      icon: LayoutDashboard,
      count: undefined,
    },
    {
      route: 'manage_artists' as AdminRoute,
      label: 'Mon profil artiste',
      icon: UserCheck,
      count: undefined,
    },
    {
      route: 'manage_albums' as AdminRoute,
      label: 'Albums',
      icon: Disc,
      count: stats.albumsCount,
    },
    {
      route: 'manage_songs' as AdminRoute,
      label: 'Morceaux',
      icon: Music,
      count: stats.songsCount,
    },
    {
      route: 'manage_categories' as AdminRoute,
      label: 'Catégories',
      icon: Tag,
      count: stats.categoriesCount,
    },
  ];

  const mainNavItems = isArtist ? artistNavItems : adminNavItems;

  const quickActions = isArtist
    ? [
        { route: 'add_song' as AdminRoute, label: 'Soumettre un morceau' },
        { route: 'add_album' as AdminRoute, label: 'Soumettre un album' },
      ]
    : [
        { route: 'add_song' as AdminRoute, label: 'Ajouter un morceau' },
        { route: 'add_album' as AdminRoute, label: 'Créer un album' },
        { route: 'register_artist' as AdminRoute, label: 'Enregistrer un artiste' },
      ];

  const handleItemClick = (route: AdminRoute) => {
    onNavigate(route);
    onCloseMobileDrawer();
  };

  const content = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 select-none">
      {/* Brand Header */}
      <div className="px-4 h-14 border-b border-slate-200/80 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => handleItemClick('dashboard')}
          className="flex items-center gap-2.5 cursor-pointer text-left"
        >
          <img
            src="/images/titan-t.png"
            alt="Titan Tunes"
            className="w-7 h-7 object-contain shrink-0"
          />
          <span className="font-display font-bold tracking-tight text-slate-900 text-sm whitespace-nowrap">
            Titan Tunes
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobileDrawer}
          className="lg:hidden p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          aria-label="Fermer le menu"
        >
          <X size={18} />
        </button>
      </div>

      {/* Scrollable Nav Area */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {/* Main Navigation */}
        <div>
          <div className="px-2.5 mb-1.5 text-[11px] font-medium text-slate-400">
            Catalogue
          </div>
          <nav className="space-y-0.5">
            {mainNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleItemClick(item.route)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white font-semibold dark:bg-[#EA580C]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      size={16}
                      className={isActive ? 'text-white shrink-0' : 'text-slate-400 shrink-0'}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.count !== undefined && (
                    <span
                      className={`text-xs tabular-nums font-mono ${
                        isActive ? 'text-slate-300 dark:text-orange-100' : 'text-slate-400'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Access & Monetization (Admin only) */}
        {!isArtist && (
          <div className="pt-4 border-t border-slate-200/70">
            <div className="px-2.5 mb-1.5 text-[11px] font-medium text-slate-400">
              Accès &amp; monétisation
            </div>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => handleItemClick('album_access_manager')}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-[13px] transition-colors flex items-center justify-between cursor-pointer ${
                  currentRoute === 'album_access_manager'
                    ? 'bg-slate-900 text-white font-semibold dark:bg-[#EA580C]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <Disc
                    size={16}
                    className={
                      currentRoute === 'album_access_manager'
                        ? 'text-white shrink-0'
                        : 'text-slate-400 shrink-0'
                    }
                  />
                  <span className="truncate">Albums VIP / Gratuit</span>
                </div>
                <ChevronRight size={13} className="opacity-40 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => handleItemClick('song_access_manager')}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-[13px] transition-colors flex items-center justify-between cursor-pointer ${
                  currentRoute === 'song_access_manager'
                    ? 'bg-slate-900 text-white font-semibold dark:bg-[#EA580C]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <Mic2
                    size={16}
                    className={
                      currentRoute === 'song_access_manager'
                        ? 'text-white shrink-0'
                        : 'text-slate-400 shrink-0'
                    }
                  />
                  <span className="truncate">Morceaux VIP / Gratuit</span>
                </div>
                <ChevronRight size={13} className="opacity-40 shrink-0" />
              </button>
            </div>
          </div>
        )}

        {/* Quick Creation */}
        <div className="pt-4 border-t border-slate-200/70">
          <div className="px-2.5 mb-1.5 text-[11px] font-medium text-slate-400">
            Publication rapide
          </div>
          <div className="space-y-0.5">
            {quickActions.map((action) => {
              const isActive = currentRoute === action.route;
              return (
                <button
                  type="button"
                  key={action.route}
                  onClick={() => handleItemClick(action.route)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[13px] transition-colors flex items-center justify-between cursor-pointer ${
                    isActive
                      ? 'bg-slate-100 text-slate-900 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 font-medium'
                  }`}
                >
                  <span className="truncate">{action.label}</span>
                  <ChevronRight size={13} className="text-slate-300 shrink-0" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Workspace Preferences */}
        <div className="pt-4 border-t border-slate-200/70 space-y-1">
          <div className="px-2.5 mb-1 text-[11px] font-medium text-slate-400">
            Préférences
          </div>

          <button
            type="button"
            onClick={() => onToggleMobileFrame(!isMobileFrame)}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 transition cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              {isMobileFrame ? (
                <Smartphone size={15} className="text-[#EA580C]" />
              ) : (
                <Monitor size={15} className="text-slate-400" />
              )}
              <span>{isMobileFrame ? 'Aperçu mobile actif' : 'Vue bureau'}</span>
            </span>
            <span className="text-[11px] text-slate-400">Basculer</span>
          </button>

          {!isArtist && (
            <>
              <button
                type="button"
                onClick={() => onToggleShowEndpoints(!showEndpoints)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 transition cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  {showEndpoints ? (
                    <Eye size={15} className="text-[#EA580C]" />
                  ) : (
                    <EyeOff size={15} className="text-slate-400" />
                  )}
                  <span>Détails techniques</span>
                </span>
                <span className="text-[11px] text-slate-400">
                  {showEndpoints ? 'Affichés' : 'Masqués'}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenSwaggerSettings}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 transition cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <SlidersHorizontal size={15} className="text-slate-400" />
                  <span>Serveur catalogue</span>
                </span>
                <span className="text-[11px] text-slate-400">
                  {backendConfig.isConnected ? 'Connecté' : 'Local'}
                </span>
              </button>
            </>
          )}
        </div>

        {/* Technical Console & Docs (Developer mode + Admin only) */}
        {!isArtist && showEndpoints && (
          <div className="pt-4 border-t border-slate-200/70 space-y-0.5">
            <div className="px-2.5 mb-1 text-[11px] font-medium text-slate-400">
              Outils API
            </div>
            <button
              type="button"
              onClick={() => handleItemClick('api_console')}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-mono transition cursor-pointer ${
                currentRoute === 'api_console'
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2">
                <Terminal size={14} />
                <span>Console REST</span>
              </span>
              <ChevronRight size={12} className="opacity-40" />
            </button>
            <button
              type="button"
              onClick={() => handleItemClick('swagger_view')}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-mono transition cursor-pointer ${
                currentRoute === 'swagger_view'
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2">
                <Radio size={14} />
                <span>OpenAPI</span>
              </span>
              <ChevronRight size={12} className="opacity-40" />
            </button>
          </div>
        )}
      </div>

      {/* Session Footer */}
      {onLogout && (
        <div className="p-3 border-t border-slate-200/80 flex items-center justify-between gap-2 text-xs">
          <div className="min-w-0">
            <div className="font-semibold text-slate-900 truncate">
              {adminLogin || (isArtist ? 'Artiste' : 'Administrateur')}
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {isArtist ? 'Compte artiste' : 'Responsable catalogue'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onCloseMobileDrawer();
              onLogout();
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-red-200 hover:bg-red-50 text-slate-600 hover:text-red-600 font-medium text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0"
            title="Se déconnecter"
          >
            <LogOut size={13} />
            <span>Quitter</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex w-60 xl:w-64 shrink-0 h-screen sticky top-0 z-30 flex-col">
        {content}
      </aside>

      {isMobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobileDrawer}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10 animate-in slide-in-from-left duration-200 shadow-xl">
            {content}
          </div>
        </div>
      )}
    </>
  );
};
