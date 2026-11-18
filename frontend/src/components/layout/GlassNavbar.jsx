import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { BookOpen, LogOut, User as UserIcon, Home, Compass, Layers, ChevronDown, Menu, X, ArrowRight, BarChart3, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const GlassNavbar = () => {
  const { user, logout, isAuthenticated, isAdmin, isLibrarian } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);
  const mobileMenuRef = useRef(null);

  // Close menus when route changes
  useEffect(() => {
    setDropdownOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Handle escape key and click outside
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };

    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(e.target) &&
        !e.target.closest('#mobile-menu-trigger')
      ) {
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const getRoleLabel = (role) => {
    if (role === 'admin') return 'Admin';
    if (role === 'librarian') return 'Librarian';
    return 'Member';
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-gray-200 select-none shadow-2xs">
      <div className="max-w-6xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Brand (Left Column) */}
        <Link to="/" className="flex items-center gap-3 group select-none shrink-0" aria-label="BookNest Institutional Library">
          <div className="w-9 h-9 rounded-xl bg-blue-700 flex items-center justify-center text-white shadow-2xs shrink-0">
            <BookOpen className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-extrabold tracking-tight text-gray-900 leading-tight">
              BookNest
            </span>
            <span className="text-[11px] text-gray-500 font-medium tracking-normal hidden xs:inline sm:inline">
              Institutional Library
            </span>
          </div>
        </Link>

        {/* Center Role-Specific Segmented Navigation Tabs (hidden on < md) */}
        <nav
          className="hidden md:flex items-center gap-1 bg-gray-100 p-1 rounded-xl border border-gray-200"
          aria-label="Main Navigation"
        >
          {/* Member / Public Tabs */}
          {!isLibrarian && !isAdmin && (
            <>
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] transition-all flex items-center gap-1.5 select-none ${
                    isActive
                      ? 'bg-white text-blue-700 font-bold shadow-2xs border border-gray-200/70'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60 font-medium'
                  }`
                }
              >
                <Home className="w-4 h-4" />
                <span>Home</span>
              </NavLink>

              <NavLink
                to="/catalogue"
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] transition-all flex items-center gap-1.5 select-none ${
                    isActive || location.pathname.startsWith('/books')
                      ? 'bg-white text-blue-700 font-bold shadow-2xs border border-gray-200/70'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60 font-medium'
                  }`
                }
              >
                <Compass className="w-4 h-4" />
                <span>Catalogue</span>
              </NavLink>

              <NavLink
                to="/member/dashboard"
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] transition-all flex items-center gap-1.5 select-none ${
                    isActive
                      ? 'bg-white text-blue-700 font-bold shadow-2xs border border-gray-200/70'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60 font-medium'
                  }`
                }
                title="Personal reading list & loans"
              >
                <BookOpen className="w-4 h-4" />
                <span>My Books &amp; Dashboard</span>
              </NavLink>
            </>
          )}

          {/* Librarian Tabs */}
          {isLibrarian && (
            <>
              <NavLink
                to="/librarian/dashboard"
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] transition-all flex items-center gap-1.5 select-none ${
                    isActive
                      ? 'bg-white text-blue-700 font-bold shadow-2xs border border-gray-200/70'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60 font-medium'
                  }`
                }
              >
                <Home className="w-4 h-4" />
                <span>Dashboard</span>
              </NavLink>

              <NavLink
                to="/catalogue"
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] transition-all flex items-center gap-1.5 select-none ${
                    isActive
                      ? 'bg-white text-blue-700 font-bold shadow-2xs border border-gray-200/70'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60 font-medium'
                  }`
                }
              >
                <Compass className="w-4 h-4" />
                <span>Catalogue</span>
              </NavLink>

              <NavLink
                to="/librarian/books"
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] transition-all flex items-center gap-1.5 select-none ${
                    isActive || location.pathname.includes('/books/new') || location.pathname.includes('/edit')
                      ? 'bg-white text-blue-700 font-bold shadow-2xs border border-gray-200/70'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60 font-medium'
                  }`
                }
              >
                <Layers className="w-4 h-4" />
                <span>Manage Books</span>
              </NavLink>

              <NavLink
                to="/circulation"
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] transition-all flex items-center gap-1.5 select-none ${
                    isActive
                      ? 'bg-white text-blue-700 font-bold shadow-2xs border border-gray-200/70'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60 font-medium'
                  }`
                }
              >
                <Layers className="w-4 h-4" />
                <span>Circulation</span>
              </NavLink>

              <NavLink
                to="/librarian/reports"
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] transition-all flex items-center gap-1.5 select-none ${
                    isActive
                      ? 'bg-white text-blue-700 font-bold shadow-2xs border border-gray-200/70'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60 font-medium'
                  }`
                }
              >
                <BarChart3 className="w-4 h-4" />
                <span>Reports</span>
              </NavLink>
            </>
          )}

          {/* Admin Tabs */}
          {isAdmin && (
            <>
              <NavLink
                to="/admin/dashboard"
                end
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] transition-all flex items-center gap-1.5 select-none ${
                    isActive
                      ? 'bg-white text-blue-700 font-bold shadow-2xs border border-gray-200/70'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60 font-medium'
                  }`
                }
              >
                <Home className="w-4 h-4" />
                <span>Dashboard</span>
              </NavLink>

              <NavLink
                to="/catalogue"
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] transition-all flex items-center gap-1.5 select-none ${
                    isActive
                      ? 'bg-white text-blue-700 font-bold shadow-2xs border border-gray-200/70'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60 font-medium'
                  }`
                }
              >
                <Compass className="w-4 h-4" />
                <span>Catalogue</span>
              </NavLink>

              <NavLink
                to="/admin/books"
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] transition-all flex items-center gap-1.5 select-none ${
                    isActive || location.pathname.includes('/books/new') || location.pathname.includes('/edit')
                      ? 'bg-white text-blue-700 font-bold shadow-2xs border border-gray-200/70'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60 font-medium'
                  }`
                }
              >
                <Layers className="w-4 h-4" />
                <span>Manage Books</span>
              </NavLink>

              <NavLink
                to="/circulation"
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] transition-all flex items-center gap-1.5 select-none ${
                    isActive
                      ? 'bg-white text-blue-700 font-bold shadow-2xs border border-gray-200/70'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60 font-medium'
                  }`
                }
              >
                <Layers className="w-4 h-4" />
                <span>Circulation</span>
              </NavLink>

              <NavLink
                to="/admin/users"
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] transition-all flex items-center gap-1.5 select-none ${
                    isActive
                      ? 'bg-white text-blue-700 font-bold shadow-2xs border border-gray-200/70'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60 font-medium'
                  }`
                }
              >
                <Users className="w-4 h-4" />
                <span>Users</span>
              </NavLink>

              <NavLink
                to="/admin/reports"
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] transition-all flex items-center gap-1.5 select-none ${
                    isActive
                      ? 'bg-white text-blue-700 font-bold shadow-2xs border border-gray-200/70'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60 font-medium'
                  }`
                }
              >
                <BarChart3 className="w-4 h-4" />
                <span>Reports</span>
              </NavLink>
            </>
          )}
        </nav>

        {/* Right Section: Desktop User Pill + Mobile Menu Toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          {isAuthenticated ? (
            <div className="relative shrink-0" ref={dropdownRef}>
              {/* Desktop User Pill */}
              <button
                type="button"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="hidden md:flex items-center gap-2.5 h-10 px-3.5 rounded-xl bg-white hover:bg-gray-50 border border-gray-200 shadow-2xs transition-all select-none cursor-pointer"
                aria-label="User account menu"
                aria-expanded={dropdownOpen}
              >
                <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center shrink-0">
                  {getInitials(user?.name)}
                </div>
                <div className="flex flex-col text-left leading-tight">
                  <span className="text-xs font-bold text-gray-900 max-w-[110px] truncate">
                    {user?.name?.split(' ')[0] || 'Member'}
                  </span>
                  <span className="text-[10px] text-gray-500 font-medium">
                    {getRoleLabel(user?.role)}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400 ml-0.5" />
              </button>

              {/* Mobile Compact User Pill */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden flex items-center gap-2 h-9 px-2.5 rounded-xl bg-white hover:bg-gray-50 border border-gray-200 shadow-2xs"
                aria-label="Open mobile navigation menu"
              >
                <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-[11px] font-bold flex items-center justify-center shrink-0">
                  {getInitials(user?.name)}
                </div>
                <span className="text-xs font-semibold text-gray-800">
                  {user?.name?.split(' ')[0] || 'User'}
                </span>
              </button>

              {/* Desktop Account Dropdown Menu */}
              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-200 p-2 z-50 animate-slide-down">
                  <div className="px-3 py-2 border-b border-gray-100">
                    <p className="text-xs font-bold text-gray-900 truncate">{user?.name}</p>
                    <p className="text-[11px] text-gray-500 truncate">{user?.email}</p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                        {getRoleLabel(user?.role)}
                      </span>
                      <span className="text-[10px] font-mono text-gray-400">
                        {user?.memberId || 'BN-001'}
                      </span>
                    </div>
                  </div>

                  <div className="py-1 border-b border-gray-100">
                    <Link
                      to={
                        user?.role === 'admin'
                          ? '/admin/dashboard'
                          : user?.role === 'librarian'
                          ? '/librarian/dashboard'
                          : '/member/dashboard'
                      }
                      onClick={() => setDropdownOpen(false)}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-gray-800 hover:bg-blue-50 hover:text-blue-700 rounded-lg transition-colors text-left cursor-pointer"
                    >
                      <UserIcon className="w-3.5 h-3.5 text-gray-500" />
                      <span>{user?.role === 'member' ? 'Member Dashboard' : 'Dashboard'}</span>
                    </Link>

                    {user?.role === 'admin' && (
                      <Link
                        to="/admin/users"
                        onClick={() => setDropdownOpen(false)}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-gray-800 hover:bg-blue-50 hover:text-blue-700 rounded-lg transition-colors text-left cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5 text-gray-500" />
                        <span>Manage Users &amp; Staff</span>
                      </Link>
                    )}
                  </div>

                  <div className="pt-1">
                    <button
                      onClick={() => {
                        setDropdownOpen(false);
                        logout();
                        navigate('/login');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors text-left cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate('/login')}
                className="h-9 px-4 rounded-xl text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white shadow-2xs inline-flex items-center gap-1.5 select-none cursor-pointer"
              >
                <UserIcon className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            </div>
          )}

          {/* Mobile Menu Button (Hamburger / Close) */}
          <button
            id="mobile-menu-trigger"
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden w-9 h-9 rounded-xl bg-white hover:bg-gray-50 border border-gray-200 flex items-center justify-center text-gray-700 shadow-2xs transition-colors cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Responsive Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          ref={mobileMenuRef}
          className="md:hidden border-t border-gray-200 bg-white p-4 shadow-xl select-none max-h-[calc(100vh-64px)] overflow-y-auto"
          role="dialog"
          aria-label="Mobile Navigation"
        >
          {/* User header on mobile */}
          {isAuthenticated && (
            <div className="pb-3 mb-3 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center shrink-0">
                  {getInitials(user?.name)}
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">{user?.name}</p>
                  <p className="text-[11px] text-gray-500">{user?.email}</p>
                </div>
              </div>
              <span className="text-[10px] font-semibold uppercase px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
                {getRoleLabel(user?.role)}
              </span>
            </div>
          )}

          {/* Role-Specific Navigation Links */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-3 py-1">
              {isAdmin ? 'Administration' : isLibrarian ? 'Librarian Desk' : 'Navigation'}
            </div>

            {/* Member / Public Mobile Links */}
            {!isLibrarian && !isAdmin && (
              <>
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    location.pathname === '/' ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Home className="w-4 h-4" />
                    <span>Home</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                </Link>

                <Link
                  to="/catalogue"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    location.pathname === '/catalogue' ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Compass className="w-4 h-4" />
                    <span>Browse Catalogue</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                </Link>

                <Link
                  to={isAuthenticated ? '/member/dashboard' : '/login'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    location.pathname === '/member/dashboard' ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <BookOpen className="w-4 h-4" />
                    <span>My Books &amp; Dashboard</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                </Link>
              </>
            )}

            {/* Librarian Mobile Links */}
            {isLibrarian && (
              <>
                <Link
                  to="/librarian/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    location.pathname === '/librarian/dashboard' ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Home className="w-4 h-4" />
                    <span>Librarian Dashboard</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                </Link>

                <Link
                  to="/catalogue"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    location.pathname === '/catalogue' ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Compass className="w-4 h-4" />
                    <span>Catalogue</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                </Link>

                <Link
                  to="/librarian/books"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    location.pathname === '/librarian/books' ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Layers className="w-4 h-4" />
                    <span>Manage Books</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                </Link>

                <Link
                  to="/circulation"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    location.pathname === '/circulation' ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Layers className="w-4 h-4" />
                    <span>Circulation Desk</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                </Link>

                <Link
                  to="/librarian/reports"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    location.pathname.includes('/reports') ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <BarChart3 className="w-4 h-4" />
                    <span>Reports &amp; Analytics</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                </Link>
              </>
            )}

            {/* Admin Mobile Links */}
            {isAdmin && (
              <>
                <Link
                  to="/admin/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    location.pathname === '/admin/dashboard' ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Home className="w-4 h-4" />
                    <span>Admin Dashboard</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                </Link>

                <Link
                  to="/catalogue"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    location.pathname === '/catalogue' ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Compass className="w-4 h-4" />
                    <span>Catalogue</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                </Link>

                <Link
                  to="/admin/books"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    location.pathname === '/admin/books' ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Layers className="w-4 h-4" />
                    <span>Manage Books</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                </Link>

                <Link
                  to="/circulation"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    location.pathname === '/circulation' ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Layers className="w-4 h-4" />
                    <span>Circulation Desk</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                </Link>

                <Link
                  to="/admin/users"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    location.pathname === '/admin/users' ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Users className="w-4 h-4" />
                    <span>Manage Users &amp; Staff</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                </Link>

                <Link
                  to="/admin/reports"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    location.pathname.includes('/reports') ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <BarChart3 className="w-4 h-4" />
                    <span>Reports &amp; Analytics</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                </Link>
              </>
            )}
          </div>

          {/* Action Footer inside mobile drawer */}
          <div className="pt-3 mt-3 border-t border-gray-100">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                  navigate('/login');
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 text-xs font-semibold transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out of BookNest</span>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2.5 text-center text-xs font-semibold bg-gray-900 text-white rounded-xl hover:bg-black transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2.5 text-center text-xs font-semibold border border-gray-300 text-gray-800 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
