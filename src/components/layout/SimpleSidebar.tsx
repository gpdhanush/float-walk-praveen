import { useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { t } from '@/lib/i18n';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { getLogoUrl } from '@/lib/utils/logoUtils';
import {
  LayoutDashboard, Users, FileText,
  Receipt, BarChart3, Settings, Package, ClipboardList, CalendarDays, Star, Images, ListChecks, Store, History
} from 'lucide-react';

const adminLinks = [
  { to: '/', icon: LayoutDashboard, label: 'dashboard' },
  { to: '/invoices', icon: FileText, label: 'invoices' },
  { to: '/customers', icon: Users, label: 'customers' },
  { to: '/products', icon: Package, label: 'products' },
  { to: '/expenses', icon: Receipt, label: 'expenses' },
  { to: '/reports', icon: BarChart3, label: 'reports' },
  { to: '/settings', icon: Settings, label: 'settings' },
  { to: '/audit-logs', icon: History, label: 'audit_log' },
];

const employeeLinks = [
  { to: '/', icon: LayoutDashboard, label: 'dashboard' },
  { to: '/invoices', icon: FileText, label: 'invoices' },
  { to: '/customers', icon: Users, label: 'customers' },
  { to: '/products', icon: Package, label: 'products' },
  { to: '/expenses', icon: Receipt, label: 'expenses' },
];

const webLinks = [
  { to: '/web/enquiries', icon: ClipboardList, label: 'Enquiries' },
  { to: '/web/appointments', icon: CalendarDays, label: 'Appointments' },
  { to: '/web/testimonials', icon: Star, label: 'Testimonials' },
  { to: '/web/gallery', icon: Images, label: 'Gallery' },
  { to: '/web/services', icon: ListChecks, label: 'Services' },
  { to: '/web-settings/store-status', icon: Store, label: 'Store status' },
];

const sidebarLinkClass =
  'sidebar-nav-link flex items-center gap-2 rounded-[10px] border-r-4 border-transparent px-2 text-[13px] font-medium text-slate-600 transition-colors duration-150 hover:bg-indigo-50 hover:text-indigo-700 dark:text-sidebar-foreground dark:hover:bg-indigo-950/30 dark:hover:text-indigo-300';

function isSidebarLinkActive(pathname: string, route: string): boolean {
  if (route === '/') return pathname === route;

  return pathname === route
    || pathname.startsWith(`${route}/`)
    || (route === '/invoices' && pathname.startsWith('/invoice/'));
}

export function SimpleSidebar({ collapsed, onCollapsedChange }: { collapsed: boolean; onCollapsedChange: (collapsed: boolean) => void }) {
  const user = useAuthStore(s => s.user);
  const storeName = useSettingsStore(s => s.storeName);
  const logoUrl = useSettingsStore(s => s.logoUrl);
  const language = useSettingsStore(s => s.language);
  const { pathname } = useLocation();
  
  const links = user?.role === 'admin' ? adminLinks : employeeLinks;
  
  // Get full URL for logo
  const fullLogoUrl = getLogoUrl(logoUrl);
  const [logoError, setLogoError] = useState(false);

  return (
    <div className="relative">
      <aside className={cn('sidebar-sora fixed left-0 top-0 z-[50] h-dvh bg-card text-card-foreground flex flex-col border-r border-border transition-[width] duration-200', collapsed ? 'w-20' : 'w-64')}>
        <div className={cn('relative h-14 border-b border-border flex items-center', collapsed ? 'justify-center px-2' : 'px-2')}>
          <div className={cn('flex items-center gap-4', collapsed && 'justify-center')}>
            {fullLogoUrl && !logoError ? (
              <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center overflow-hidden flex-shrink-0 border-2 border-indigo-100 dark:bg-indigo-950/40 dark:border-indigo-800">
                <img 
                  src={fullLogoUrl} 
                  alt="Logo" 
                  className="w-full h-full object-cover"
                  loading="eager"
                  decoding="async"
                  style={{ imageRendering: 'crisp-edges' }}
                  onError={() => setLogoError(true)}
                />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center overflow-hidden flex-shrink-0 border-2 border-indigo-100 dark:bg-indigo-950/40 dark:border-indigo-800">
                <span className="text-base font-bold text-indigo-700 dark:text-indigo-300">
                  {storeName?.charAt(0)?.toUpperCase() || 'S'}
                </span>
              </div>
            )}
            <div className={cn('min-w-0 flex-1', collapsed && 'hidden')}>
              <h1 className="truncate font-display font-bold text-sm text-foreground leading-tight">{storeName}</h1>
              {/* <p className="text-xs text-muted-foreground dark:text-sidebar-foreground/60">FloatWalk Admin</p> */}
            </div>
          </div>
        </div>

        <nav className={cn('sidebar-nav flex-1 space-y-0.5 overflow-y-auto', collapsed ? 'p-1.5' : 'p-2')}>
          {links.map(link => {
            const isActive = isSidebarLinkActive(pathname, link.to);
            
            return (
              <Link
                key={link.to}
                to={link.to}
                aria-current={isActive ? 'page' : undefined}
                aria-label={collapsed ? t(link.label, language) : undefined}
                title={collapsed ? t(link.label, language) : undefined}
                className={cn(
                  sidebarLinkClass,
                  collapsed && 'justify-center px-2',
                  isActive
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/30 dark:text-indigo-300'
                    : undefined
                )}
              >
                <link.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className={collapsed ? 'hidden' : undefined}>{t(link.label, language)}</span>
              </Link>
            );
          })}
          {user?.role === 'admin' && <div className="mt-2 border-t border-border pt-2">
            {!collapsed && <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Web</div>}
            <div className="space-y-0.5">
            {webLinks.map((link) => {
              const isActive = isSidebarLinkActive(pathname, link.to);
              return <Link key={link.to} to={link.to} aria-current={isActive ? 'page' : undefined} aria-label={collapsed ? link.label : undefined} title={collapsed ? link.label : undefined} className={cn(sidebarLinkClass, collapsed && 'justify-center px-2', isActive && 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/30 dark:text-indigo-300')}><link.icon className="h-4 w-4 shrink-0" aria-hidden="true" /><span className={collapsed ? 'hidden' : undefined}>{link.label}</span></Link>;
            })}
            </div>
          </div>}
        </nav>

      </aside>
    </div>
  );
}
