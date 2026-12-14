import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useMatchBadge } from '../hooks/useMatchBadge';
import {
  LayoutDashboard, Upload, Briefcase, MessageSquare,
  Kanban, FileText, Users, LogOut, Menu, Rocket,
  Bell, ChevronRight,
} from 'lucide-react';
import clsx from 'clsx';

// ── Badge dot ─────────────────────────────────────────────────────────────────
const Badge = ({ count }) => {
  if (!count) return null;
  return (
    <span className="ml-auto flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
      {count > 9 ? '9+' : count}
    </span>
  );
};

// ── Single nav item ───────────────────────────────────────────────────────────
const NavItem = ({ to, icon: Icon, label, badge, onClick }) => (
  <NavLink
    to={to}
    onClick={onClick}
    className={({ isActive }) =>
      clsx(
        'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
        isActive
          ? 'bg-brand-600 text-white'
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
      )
    }
  >
    {({ isActive }) => (
      <>
        <Icon size={17} className="flex-shrink-0" />
        <span className="flex-1 min-w-0 truncate">{label}</span>
        {badge > 0 && (
          <Badge count={badge} />
        )}
      </>
    )}
  </NavLink>
);

// ── Readiness mini-bar ────────────────────────────────────────────────────────
const ReadinessBar = ({ score }) => {
  const color = score >= 70 ? 'bg-green-500' : score >= 50 ? 'bg-yellow-400' : 'bg-red-400';
  const label = score >= 70 ? 'Ready' : score >= 50 ? 'At Risk' : 'Not Ready';
  return (
    <div className="px-4 pb-4">
      <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
        <div className="flex justify-between text-xs mb-2">
          <span className="font-medium text-gray-600">Readiness</span>
          <span className={clsx('font-bold', score >= 70 ? 'text-green-600' : score >= 50 ? 'text-yellow-600' : 'text-red-500')}>
            {label}
          </span>
        </div>
        <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <div
            className={clsx('h-full rounded-full transition-all duration-700', color)}
            style={{ width: `${score}%` }}
          />
        </div>
        <p className="text-right text-xs text-gray-400 mt-1">{score}/100</p>
      </div>
    </div>
  );
};

// ── Sidebar content ───────────────────────────────────────────────────────────
function SidebarContent({ user, navItems, badgeCount, onLogout, onClose }) {
  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 py-5 border-b border-gray-100">
        <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center flex-shrink-0">
          <Rocket size={16} className="text-white" />
        </div>
        <div className="min-w-0">
          <span className="font-bold text-gray-900 text-sm">CareerLaunch</span>
          <p className="text-xs text-gray-400 truncate">Placement Copilot</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => (
          <NavItem
            key={item.to}
            {...item}
            onClick={onClose}
          />
        ))}
      </nav>

      {/* Readiness bar (students only) */}
      {user?.role === 'student' && (
        <ReadinessBar score={user?.readinessScore ?? 0} />
      )}

      {/* User block */}
      <div className="border-t border-gray-100 p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-gray-900 truncate">{user?.name}</p>
            <p className="text-xs text-gray-400 capitalize">{user?.role?.replace('_', ' ')}</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-600 transition-colors w-full"
        >
          <LogOut size={15} />
          Sign out
        </button>
      </div>
    </div>
  );
}

// ── Main layout ───────────────────────────────────────────────────────────────
export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { badgeCount, clearBadge } = useMatchBadge();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isOfficer = user?.role === 'placement_officer' || user?.role === 'admin';

  const navItems = [
    { to: '/dashboard',  icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/upload',     icon: Upload,          label: 'Upload Resume' },
    { to: '/jobs',       icon: Briefcase,       label: 'Job Board', badge: badgeCount },
    { to: '/interview',  icon: MessageSquare,   label: 'Mock Interview' },
    { to: '/kanban',     icon: Kanban,          label: 'Applications' },
    { to: '/documents',  icon: FileText,        label: 'Documents' },
    ...(isOfficer
      ? [{ to: '/officer', icon: Users, label: 'Officer Dashboard' }]
      : []
    ),
  ];

  const sidebarProps = {
    user,
    navItems,
    badgeCount,
    onLogout: handleLogout,
    onClose: () => setSidebarOpen(false),
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-60 bg-white border-r border-gray-200 flex-shrink-0">
        <SidebarContent {...sidebarProps} />
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-60 bg-white shadow-xl">
            <SidebarContent {...sidebarProps} />
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile header */}
        <header className="md:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-gray-200">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center">
              <Rocket size={14} className="text-white" />
            </div>
            <span className="font-bold text-gray-900 text-sm">CareerLaunch</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Notification bell (mobile) */}
            <button
              onClick={() => { navigate('/jobs'); clearBadge(); }}
              className="relative p-1.5"
            >
              <Bell size={20} className="text-gray-600" />
              {badgeCount > 0 && (
                <span className="absolute top-0 right-0 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {badgeCount > 9 ? '9+' : badgeCount}
                </span>
              )}
            </button>
            <button onClick={() => setSidebarOpen(true)} className="p-1.5">
              <Menu size={20} className="text-gray-600" />
            </button>
          </div>
        </header>

        {/* Match alert banner */}
        {badgeCount > 0 && (
          <div className="bg-brand-600 text-white px-4 py-2 flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2">
              🎯 <strong>{badgeCount}</strong> new job{badgeCount !== 1 ? 's' : ''} match your profile above 70%!
            </span>
            <button
              onClick={() => { navigate('/jobs'); clearBadge(); }}
              className="flex items-center gap-1 text-xs font-semibold underline-offset-2 hover:underline flex-shrink-0"
            >
              View <ChevronRight size={13} />
            </button>
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
