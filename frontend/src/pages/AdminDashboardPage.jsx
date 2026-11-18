import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { bookService } from '../services/bookService';
import { authService } from '../services/authService';
import { Users, BookOpen, Layers, Tag, ArrowRight, BarChart3, Clock, ShieldCheck, UserCheck } from 'lucide-react';
import { formatDate } from '../utils/formatters';
import { Skeleton } from '../components/common/Skeleton';

export const AdminDashboardPage = () => {
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    totalTitles: 0,
    totalVolumes: 0,
    availableCopies: 0,
    categoriesCount: 0,
  });
  const [userStats, setUserStats] = useState({
    users: [],
    total: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadAdminData = async () => {
      setIsLoading(true);
      try {
        const [bookStatsRes, usersRes] = await Promise.all([
          bookService.getStats(),
          authService.getUsers(),
        ]);

        if (bookStatsRes.success) setStats(bookStatsRes.data);
        if (usersRes.success) setUserStats(usersRes.data);
      } catch (err) {
        console.error('Failed to load admin dashboard data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadAdminData();
  }, []);

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return 'bg-slate-800 text-white border-slate-700 font-semibold';
      case 'librarian':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  const getAvatarInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="w-full bg-slate-50 min-h-screen pb-20 text-slate-900">
      {/* Administrator Governance Header */}
      <section className="bg-white border-b border-slate-200 py-6 sm:py-8 mb-8 select-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Institutional Governance Console
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Oversee campus library holdings, review member accounts, and track circulation volume.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/admin/reports"
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-semibold shadow-2xs transition-colors inline-flex items-center gap-1.5"
              >
                <span>View Analytics Reports</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6">

      {/* 4 Stat Cards in a Row (Screen 3 Mockup Style) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Total Users */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
              Total Users
            </div>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-mono">
                {userStats.total || userStats.users.length}
              </div>
            )}
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-6 h-6 stroke-[2]" />
          </div>
        </div>

        {/* Total Titles */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
              Total Titles
            </div>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-mono">
                {stats.totalTitles}
              </div>
            )}
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6 stroke-[2]" />
          </div>
        </div>

        {/* Total Volumes */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
              Total Volumes
            </div>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-mono">
                {stats.totalVolumes}
              </div>
            )}
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Layers className="w-6 h-6 stroke-[2]" />
          </div>
        </div>

        {/* Categories */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
              Categories
            </div>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-mono">
                {stats.categoriesCount}
              </div>
            )}
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Tag className="w-6 h-6 stroke-[2]" />
          </div>
        </div>
      </div>

      {/* Quick Action Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {/* Manage Books */}
        <Link
          to="/admin/books"
          className="group bg-white rounded-2xl border border-gray-200 p-5 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Layers className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 group-hover:text-blue-700 transition-colors">
                Manage Books
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">Maintain the collection</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
        </Link>

        {/* Circulation Desk */}
        <Link
          to="/circulation"
          className="group bg-white rounded-2xl border border-gray-200 p-5 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <BookOpen className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 group-hover:text-amber-700 transition-colors">
                Circulation Desk
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">Scan &amp; lend books</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-amber-600 group-hover:translate-x-1 transition-all" />
        </Link>

        {/* Manage Users & Staff */}
        <Link
          to="/admin/users"
          className="group bg-white rounded-2xl border border-gray-200 p-5 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Users className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 group-hover:text-emerald-700 transition-colors">
                Manage Users
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">Librarians &amp; members</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all" />
        </Link>

        {/* Reports & Analytics */}
        <Link
          to="/admin/reports"
          className="group bg-white rounded-2xl border border-gray-200 p-5 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center group-hover:scale-105 transition-transform">
              <BarChart3 className="w-5 h-5 stroke-[2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-gray-900 group-hover:text-blue-700 transition-colors">
                  Reports
                </h3>
                <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full">
                  Live
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">Circulation metrics</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
        </Link>
      </div>

      {/* User Overview Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900 tracking-tight">User Overview</h2>
            <p className="text-xs text-gray-500 mt-0.5">Authorized institutional accounts in the system</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-gray-500 hidden sm:inline">
              {userStats.total || userStats.users.length} Registered Accounts
            </span>
            <Link
              to="/admin/users"
              className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Manage Accounts &amp; Staff</span>
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[540px]">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/70 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                <th className="py-3 px-5">Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-5 text-right">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <tr key={idx}>
                    <td className="py-3 px-5"><Skeleton className="h-8 w-44" /></td>
                    <td className="py-3 px-4"><Skeleton className="h-5 w-40" /></td>
                    <td className="py-3 px-4"><Skeleton className="h-5 w-20" /></td>
                    <td className="py-3 px-4 text-center"><Skeleton className="h-5 w-16 mx-auto" /></td>
                    <td className="py-3 px-5 text-right"><Skeleton className="h-5 w-20 ml-auto" /></td>
                  </tr>
                ))
              ) : userStats.users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-500">
                    No registered accounts found.
                  </td>
                </tr>
              ) : (
                userStats.users.map((account) => (
                  <tr key={account._id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center shrink-0">
                          {getAvatarInitials(account.name)}
                        </div>
                        <span className="font-bold text-gray-900">{account.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-600 font-mono text-[11px]">
                      {account.email}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`capitalize text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${getRoleBadge(account.role)}`}>
                        {account.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                          account.isActive !== false
                            ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                            : 'text-rose-700 bg-rose-50 border-rose-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            account.isActive !== false ? 'bg-emerald-600' : 'bg-rose-600'
                          }`}
                        />
                        <span>{account.isActive !== false ? 'Active' : 'Suspended'}</span>
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right text-gray-500 font-mono text-[11px]">
                      {formatDate(account.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      </div>
    </div>
  );
};

