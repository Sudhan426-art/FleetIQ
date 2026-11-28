import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Truck,
  Fuel,
  Wrench,
  Users,
  Sparkles,
  IndianRupee,
  MapPin,
  BatteryCharging,
  Bell,
  Upload,
  FileText,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { useAuth, UserRole } from '../context/AuthContext';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  roles: UserRole[];
}

const ALL_ROLES: UserRole[] = ['SuperAdmin', 'FleetManager', 'MaintenanceManager', 'ClientOwner'];

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Executive Dashboard', icon: <LayoutDashboard size={18} />, roles: ALL_ROLES },
  { to: '/vehicles', label: 'Vehicle Management', icon: <Truck size={18} />, roles: ['SuperAdmin', 'FleetManager', 'MaintenanceManager', 'ClientOwner'] },
  { to: '/fuel-analytics', label: 'Fuel Intelligence', icon: <Fuel size={18} />, roles: ['SuperAdmin', 'FleetManager', 'ClientOwner'] },
  { to: '/predictive-maintenance', label: 'Predictive Maintenance', icon: <Wrench size={18} />, roles: ['SuperAdmin', 'FleetManager', 'MaintenanceManager', 'ClientOwner'] },
  { to: '/drivers', label: 'Driver Behaviour', icon: <Users size={18} />, roles: ['SuperAdmin', 'FleetManager', 'ClientOwner'] },
  { to: '/recommendations', label: 'AI Recommendations', icon: <Sparkles size={18} />, roles: ALL_ROLES },
  { to: '/cost-optimization', label: 'Cost Optimization', icon: <IndianRupee size={18} />, roles: ['SuperAdmin', 'FleetManager', 'ClientOwner'] },
  { to: '/routes', label: 'Routes & Utilization', icon: <MapPin size={18} />, roles: ['SuperAdmin', 'FleetManager', 'ClientOwner'] },
  { to: '/tyre-battery', label: 'Tyre & Battery', icon: <BatteryCharging size={18} />, roles: ['SuperAdmin', 'FleetManager', 'MaintenanceManager'] },
  { to: '/alerts', label: 'Alerts & Notifications', icon: <Bell size={18} />, roles: ALL_ROLES },
  { to: '/data-import', label: 'Data Import', icon: <Upload size={18} />, roles: ['SuperAdmin', 'FleetManager'] },
  { to: '/reports', label: 'PDF Reports', icon: <FileText size={18} />, roles: ALL_ROLES },
];

export const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dark, setDark] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const visibleNav = NAV_ITEMS.filter((item) => !user || item.roles.includes(user.role));

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transform transition-transform duration-200 lg:translate-x-0 lg:static flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold shadow-lg shadow-blue-500/20">
              FQ
            </div>
            <div>
              <div className="font-bold text-base tracking-tight">FleetIQ</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Predictive Fleet AI</div>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 text-slate-400">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {visibleNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800/70">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
              <ShieldCheck size={14} />
              <span>{user?.role}</span>
            </div>
            <div className="text-sm font-medium truncate mt-0.5">{user?.fullName}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{user?.companyName}</div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setDark(!dark)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {dark ? <Sun size={14} /> : <Moon size={14} />}
              {dark ? 'Light' : 'Dark'}
            </button>
            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 text-xs font-medium hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              <LogOut size={14} />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 lg:hidden px-4 flex items-center justify-between bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
          <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <Menu size={20} />
          </button>
          <span className="font-bold">FleetIQ</span>
          <div className="w-8" />
        </header>
        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
