import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserPlus,
  Shield,
  BookOpen,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  MoreVertical,
  Trash2,
  UserCheck,
  UserX,
  Mail,
  ArrowUpDown,
  Lock,
} from 'lucide-react';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { Skeleton } from '../components/common/Skeleton';

export const ManageUsersPage = () => {
  const { user: currentUser } = useAuth();
  const { addToast } = useToast();

  const [users, setUsers] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters and search
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const debouncedSearch = useDebounce(search, 250);

  // Modal: Create New User
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'librarian',
    memberId: '',
  });
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState(null);

  // Modal: Delete User
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch users list
  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = { limit: 100 };
      if (roleFilter !== 'all') params.role = roleFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (debouncedSearch) params.search = debouncedSearch;

      const res = await authService.getUsers(params);
      if (res.success) {
        setUsers(res.data.users || []);
        setTotalCount(res.data.total || 0);
      }
    } catch (err) {
      setError(err.message || 'Failed to load user accounts.');
    } finally {
      setIsLoading(false);
    }
  }, [roleFilter, statusFilter, debouncedSearch]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Compute KPI stats across loaded accounts
  const stats = React.useMemo(() => {
    const total = totalCount;
    const librarians = users.filter((u) => u.role === 'librarian').length;
    const members = users.filter((u) => u.role === 'member').length;
    const suspended = users.filter((u) => u.isActive === false).length;
    return { total, librarians, members, suspended };
  }, [users, totalCount]);

  // Helper initials
  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Handle Create User
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setIsCreating(true);
    setCreateError(null);

    try {
      const payload = {
        name: createForm.name.trim(),
        email: createForm.email.trim(),
        password: createForm.password,
        role: createForm.role,
      };
      if (createForm.memberId.trim()) {
        payload.memberId = createForm.memberId.trim();
      }

      const res = await authService.createUser(payload);
      if (res.success) {
        addToast({
          type: 'success',
          message: `${createForm.role.charAt(0).toUpperCase() + createForm.role.slice(1)} account created for ${createForm.name}.`,
        });
        setIsCreateOpen(false);
        setCreateForm({
          name: '',
          email: '',
          password: '',
          role: 'librarian',
          memberId: '',
        });
        fetchUsers();
      }
    } catch (err) {
      setCreateError(err.message || 'Failed to create account.');
    } finally {
      setIsCreating(false);
    }
  };

  // Handle Role Change
  const handleRoleChange = async (targetUser, newRole) => {
    if (targetUser.role === newRole) return;
    if (targetUser._id === currentUser?._id) {
      addToast({
        type: 'error',
        message: 'Administrators cannot alter their own account role.',
      });
      return;
    }

    try {
      const res = await authService.updateUserRole(targetUser._id, newRole);
      if (res.success) {
        addToast({
          type: 'success',
          message: `${targetUser.name}'s role changed to ${newRole}.`,
        });
        setUsers((prev) =>
          prev.map((u) => (u._id === targetUser._id ? { ...u, role: newRole } : u))
        );
      }
    } catch (err) {
      addToast({
        type: 'error',
        message: err.message || 'Failed to change role.',
      });
    }
  };

  // Handle Status Toggle (Active / Suspended)
  const handleToggleStatus = async (targetUser) => {
    if (targetUser._id === currentUser?._id) {
      addToast({
        type: 'error',
        message: 'You cannot suspend your own administrative account.',
      });
      return;
    }

    const newStatus = !targetUser.isActive;
    try {
      const res = await authService.updateUserStatus(targetUser._id, newStatus);
      if (res.success) {
        addToast({
          type: 'success',
          message: `Account for ${targetUser.name} has been ${newStatus ? 'activated' : 'suspended'}.`,
        });
        setUsers((prev) =>
          prev.map((u) => (u._id === targetUser._id ? { ...u, isActive: newStatus } : u))
        );
      }
    } catch (err) {
      addToast({
        type: 'error',
        message: err.message || 'Failed to update account status.',
      });
    }
  };

  // Handle Delete Confirmation
  const confirmDelete = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    try {
      const res = await authService.deleteUser(userToDelete._id);
      if (res.success) {
        addToast({
          type: 'success',
          message: `Account for ${userToDelete.name} permanently removed.`,
        });
        setIsDeleteOpen(false);
        setUserToDelete(null);
        fetchUsers();
      }
    } catch (err) {
      addToast({
        type: 'error',
        message: err.message || 'Failed to delete account.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="w-full bg-slate-50 min-h-screen pb-20 text-slate-900">
      {/* Header */}
      <section className="bg-white border-b border-slate-200 py-6 sm:py-8 mb-8 select-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Link
                  to="/admin/dashboard"
                  className="text-xs font-semibold text-slate-500 hover:text-blue-700 transition-colors"
                >
                  Admin Console
                </Link>
                <span className="text-slate-300">/</span>
                <span className="text-xs font-semibold text-slate-900">User Management</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Staff &amp; Member Accounts
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Manage circulation librarians, members, and administrator roles across the library system.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={fetchUsers}
                disabled={isLoading}
                className="gap-1.5 text-xs rounded-xl"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsCreateOpen(true)}
                className="gap-1.5 text-xs rounded-xl shadow-2xs"
              >
                <UserPlus className="w-4 h-4" />
                <span>Add Account</span>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        {/* KPI Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
            <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Total Accounts
            </div>
            <div className="text-2xl font-black text-gray-900">{stats.total}</div>
            <div className="text-[11px] text-gray-400 mt-0.5">Registered accounts</div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
            <div className="text-[11px] font-bold text-blue-700 uppercase tracking-wider mb-1">
              Librarians
            </div>
            <div className="text-2xl font-black text-blue-700">{stats.librarians}</div>
            <div className="text-[11px] text-gray-400 mt-0.5">Circulation desk staff</div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
            <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Members
            </div>
            <div className="text-2xl font-black text-gray-900">{stats.members}</div>
            <div className="text-[11px] text-gray-400 mt-0.5">Active patrons</div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
            <div className="text-[11px] font-bold text-rose-600 uppercase tracking-wider mb-1">
              Suspended
            </div>
            <div className="text-2xl font-black text-rose-600">{stats.suspended}</div>
            <div className="text-[11px] text-gray-400 mt-0.5">Deactivated access</div>
          </div>
        </div>

        {/* Filter and Search Controls */}
        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, or Member ID..."
              className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 placeholder:text-gray-400 focus:outline-hidden focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 transition-all"
            />
          </div>

          {/* Role Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <div className="flex items-center bg-gray-100 p-1 rounded-xl border border-gray-200 text-xs">
              <button
                type="button"
                onClick={() => setRoleFilter('all')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  roleFilter === 'all'
                    ? 'bg-white text-blue-700 shadow-2xs font-bold'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                All Roles
              </button>
              <button
                type="button"
                onClick={() => setRoleFilter('librarian')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  roleFilter === 'librarian'
                    ? 'bg-white text-blue-700 shadow-2xs font-bold'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Librarians
              </button>
              <button
                type="button"
                onClick={() => setRoleFilter('member')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  roleFilter === 'member'
                    ? 'bg-white text-blue-700 shadow-2xs font-bold'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Members
              </button>
              <button
                type="button"
                onClick={() => setRoleFilter('admin')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  roleFilter === 'admin'
                    ? 'bg-white text-blue-700 shadow-2xs font-bold'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Admins
              </button>
            </div>

            {/* Status Dropdown */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-1.5 px-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 focus:outline-hidden focus:ring-2 focus:ring-blue-700/20"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="suspended">Suspended Only</option>
            </select>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-between text-xs text-rose-800">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={fetchUsers} className="text-xs font-semibold text-rose-700 underline">
              Retry
            </button>
          </div>
        )}

        {/* Users Table */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/70 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="py-3 px-5">Account &amp; ID</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Joined</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, idx) => (
                    <tr key={idx}>
                      <td className="py-3.5 px-5">
                        <Skeleton className="h-9 w-44" />
                      </td>
                      <td className="py-3.5 px-4">
                        <Skeleton className="h-5 w-40" />
                      </td>
                      <td className="py-3.5 px-4">
                        <Skeleton className="h-5 w-24" />
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <Skeleton className="h-5 w-16 mx-auto" />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Skeleton className="h-5 w-20 ml-auto" />
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <Skeleton className="h-7 w-28 ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-gray-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Users className="w-8 h-8 text-gray-300 stroke-[1.5]" />
                        <p className="font-semibold text-gray-700">No matching accounts found.</p>
                        <p className="text-xs text-gray-400">
                          Try adjusting your search terms or role filters.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  users.map((acc) => {
                    const isSelf = acc._id === currentUser?._id;
                    return (
                      <tr key={acc._id} className="hover:bg-gray-50/80 transition-colors">
                        {/* Account Name and Member ID */}
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center shrink-0">
                              {getInitials(acc.name)}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-gray-900">{acc.name}</span>
                                {isSelf && (
                                  <span className="text-[10px] font-semibold bg-gray-100 text-gray-600 px-1.5 py-0.2 rounded-md">
                                    You
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] font-mono text-gray-500 font-medium">
                                {acc.memberId || 'N/A'}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Email */}
                        <td className="py-3.5 px-4 text-gray-600 font-mono text-[11px]">
                          {acc.email}
                        </td>

                        {/* Role Selector */}
                        <td className="py-3.5 px-4">
                          <select
                            value={acc.role}
                            disabled={isSelf}
                            onChange={(e) => handleRoleChange(acc, e.target.value)}
                            className={`text-[11px] font-semibold px-2 py-1 rounded-lg border focus:outline-hidden transition-colors cursor-pointer ${
                              acc.role === 'admin'
                                ? 'bg-slate-800 text-white border-slate-700'
                                : acc.role === 'librarian'
                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                : 'bg-gray-50 text-gray-700 border-gray-200'
                            } ${isSelf ? 'opacity-80 cursor-not-allowed' : ''}`}
                            title={isSelf ? 'Cannot alter your own role' : 'Change account role'}
                          >
                            <option value="member">Member</option>
                            <option value="librarian">Librarian</option>
                            <option value="admin">Administrator</option>
                          </select>
                        </td>

                        {/* Account Status Badge */}
                        <td className="py-3.5 px-4 text-center">
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleToggleStatus(acc)}
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border transition-all cursor-pointer ${
                              acc.isActive
                                ? 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                                : 'text-rose-700 bg-rose-50 border-rose-200 hover:bg-rose-100'
                            } ${isSelf ? 'cursor-not-allowed opacity-80' : ''}`}
                            title={
                              isSelf
                                ? 'Cannot suspend self'
                                : acc.isActive
                                ? 'Click to suspend account'
                                : 'Click to activate account'
                            }
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                acc.isActive ? 'bg-emerald-600' : 'bg-rose-600'
                              }`}
                            />
                            <span>{acc.isActive ? 'Active' : 'Suspended'}</span>
                          </button>
                        </td>

                        {/* Joined Date */}
                        <td className="py-3.5 px-4 text-right text-gray-500 font-mono text-[11px]">
                          {formatDate(acc.createdAt)}
                        </td>

                        {/* Action Buttons */}
                        <td className="py-3.5 px-5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Suspend / Activate Quick Button */}
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => handleToggleStatus(acc)}
                              className={`p-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                                acc.isActive
                                  ? 'text-amber-700 bg-amber-50/70 border-amber-200 hover:bg-amber-100'
                                  : 'text-emerald-700 bg-emerald-50/70 border-emerald-200 hover:bg-emerald-100'
                              } ${isSelf ? 'opacity-40 cursor-not-allowed' : ''}`}
                              title={acc.isActive ? 'Suspend access' : 'Restore access'}
                            >
                              {acc.isActive ? (
                                <UserX className="w-3.5 h-3.5" />
                              ) : (
                                <UserCheck className="w-3.5 h-3.5" />
                              )}
                            </button>

                            {/* Delete User Button */}
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => {
                                setUserToDelete(acc);
                                setIsDeleteOpen(true);
                              }}
                              className={`p-1.5 rounded-lg border border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer ${
                                isSelf ? 'opacity-40 cursor-not-allowed' : ''
                              }`}
                              title={isSelf ? 'Cannot delete self' : 'Permanently remove account'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal: Create Account */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => !isCreating && setIsCreateOpen(false)}
        title="Add Staff or Member Account"
        subtitle="Create an authorized librarian, administrator, or patron record"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {createError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{createError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Account Role <span className="text-rose-500">*</span>
            </label>
            <select
              value={createForm.role}
              onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 font-semibold focus:outline-hidden focus:ring-2 focus:ring-blue-700/20"
            >
              <option value="librarian">Librarian (Circulation Desk, Catalogue & Reports)</option>
              <option value="member">Member (Patron / Student / Faculty)</option>
              <option value="admin">Administrator (Full System & User Governance)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              placeholder="e.g. Eleanor Vance"
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-hidden focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Email Address <span className="text-rose-500">*</span>
            </label>
            <input
              type="email"
              required
              value={createForm.email}
              onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
              placeholder="e.g. eleanor@booknest.internal"
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 font-mono focus:outline-hidden focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Initial Password <span className="text-rose-500">*</span>
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={createForm.password}
              onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
              placeholder="At least 6 characters"
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-hidden focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Member / Staff ID <span className="text-gray-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={createForm.memberId}
              onChange={(e) => setCreateForm({ ...createForm, memberId: e.target.value })}
              placeholder="Leave blank to auto-generate (e.g. BN-LIB-104928)"
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 font-mono focus:outline-hidden focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isCreating}
              onClick={() => setIsCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isCreating}>
              Create Account
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Delete Confirmation */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => !isDeleting && setIsDeleteOpen(false)}
        title="Remove User Account"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <p className="leading-relaxed">
              This will permanently delete the account for{' '}
              <strong>{userToDelete?.name}</strong> ({userToDelete?.email}).
            </p>
          </div>

          <p className="text-xs text-gray-600">
            Accounts with active unreturned books or unpaid fines cannot be deleted until all loans are returned and fines settled.
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isDeleting}
              onClick={() => setIsDeleteOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={confirmDelete}
              isLoading={isDeleting}
            >
              Confirm Deletion
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
export default ManageUsersPage;
