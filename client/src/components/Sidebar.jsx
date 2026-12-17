import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  User,
  BookOpen,
  Radio,
  History,
  PlusCircle,
  ListChecks,
  Users,
  ShieldCheck,
  Activity
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Sidebar = ({ isOpen }) => {
  const { user } = useAuth();

  const getLinksByRole = () => {
    if (!user) return [];

    if (user.role === 'host') {
      return [
        { name: 'Host Dashboard', path: '/dashboard', icon: LayoutDashboard },
        { name: 'My Quizzes', path: '/host/quizzes', icon: ListChecks },
        { name: 'Create Quiz', path: '/host/quizzes/new', icon: PlusCircle },
        { name: 'Live Sessions', path: '/host/live', icon: Radio },
        { name: 'Profile', path: '/profile', icon: User }
      ];
    }

    if (user.role === 'admin') {
      return [
        { name: 'Admin Overview', path: '/dashboard', icon: ShieldCheck },
        { name: 'Manage Users', path: '/admin/users', icon: Users },
        { name: 'All Quizzes', path: '/admin/quizzes', icon: ListChecks },
        { name: 'Live Monitor', path: '/admin/sessions', icon: Activity },
        { name: 'Profile', path: '/profile', icon: User }
      ];
    }

    return [
      { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { name: 'Browse Quizzes', path: '/student/quizzes', icon: BookOpen },
      { name: 'Join Live Game', path: '/live/join', icon: Radio },
      { name: 'My History', path: '/student/history', icon: History },
      { name: 'Profile', path: '/profile', icon: User }
    ];
  };

  const links = getLinksByRole();

  return (
    <aside
      className={`fixed md:sticky top-[73px] left-0 h-[calc(100vh-73px)] w-64 glass border-r border-slate-800 transition-transform duration-300 z-30 md:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="p-6 flex flex-col h-full justify-between">
        <div className="space-y-6">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest px-3 block mb-4">
              {user?.role ? `${user.role} workspace` : 'Menu'}
            </span>
            <nav className="space-y-1">
              {links.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.path}
                    to={link.path}
                    className={({ isActive }) =>
                      `flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                        isActive
                          ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/25 shadow-sm'
                          : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
                      }`
                    }
                  >
                    <Icon size={18} />
                    <span>{link.name}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        {user && (
          <div className="border-t border-slate-800/80 pt-4 px-3 space-y-1">
            <p className="text-xs font-semibold text-slate-300 truncate">{user.name}</p>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
