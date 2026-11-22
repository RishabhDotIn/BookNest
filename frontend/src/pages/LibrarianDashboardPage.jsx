import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { bookService } from '../services/bookService';
import { useAuth } from '../context/AuthContext';
import { BookOpen, Layers, CheckCircle2, Tag, ArrowRight, Clock, Calendar, Plus, Compass, BarChart3 } from 'lucide-react';
import { formatDate } from '../utils/formatters';
import { Skeleton } from '../components/common/Skeleton';
import { getBookCoverAsset } from '../utils/covers';

export const LibrarianDashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    totalTitles: 0,
    totalVolumes: 0,
    availableCopies: 0,
    categoriesCount: 0,
  });
  const [recentBooks, setRecentBooks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      setIsLoading(true);
      try {
        const [statsRes, booksRes] = await Promise.all([
          bookService.getStats(),
          bookService.getBooks({ page: 1, limit: 5 }),
        ]);

        if (statsRes.success) setStats(statsRes.data);
        if (booksRes.success && booksRes.data?.books) setRecentBooks(booksRes.data.books);
      } catch (err) {
        console.error('Failed to load librarian dashboard data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  const firstName = user?.name ? user.name.split(' ')[0] : 'Librarian';

  return (
    <div className="w-full bg-slate-50 min-h-screen pb-20 text-slate-900">
      {/* Librarian Operations Header */}
      <section className="bg-white border-b border-slate-200 py-6 sm:py-8 mb-8 select-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Librarian Operations Console
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Oversee physical collections, execute circulation desk workflows, and monitor catalogue integrity.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/circulation"
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-semibold shadow-2xs transition-colors inline-flex items-center gap-1.5"
              >
                <Layers className="w-4 h-4" />
                <span>Open Circulation Desk</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6">

      {/* 4 Stat Cards in a Row (Screen 2 Mockup Style) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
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

        {/* Available Copies */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
              Available Copies
            </div>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-mono">
                {stats.availableCopies}
              </div>
            )}
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6 stroke-[2]" />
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

      {/* 4 Quick Action Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {/* Manage Books */}
        <Link
          to="/librarian/books"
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
              <p className="text-xs text-gray-500 mt-0.5">Add, edit or catalog</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
        </Link>

        {/* View Catalogue */}
        <Link
          to="/catalogue"
          className="group bg-white rounded-2xl border border-gray-200 p-5 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Compass className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 group-hover:text-indigo-700 transition-colors">
                View Catalogue
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">Browse holdings</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
        </Link>

        {/* Circulation Desk */}
        <Link
          to="/circulation"
          className="group bg-white rounded-2xl border border-gray-200 p-5 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Calendar className="w-5 h-5 stroke-[2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-gray-900 group-hover:text-emerald-700 transition-colors">
                  Circulation Desk
                </h3>
                <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full">
                  Live
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">Issue, returns &amp; fines</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all" />
        </Link>

        {/* Reports & Analytics */}
        <Link
          to="/librarian/reports"
          className="group bg-white rounded-2xl border border-gray-200 p-5 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center group-hover:scale-105 transition-transform">
              <BarChart3 className="w-5 h-5 stroke-[2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-gray-900 group-hover:text-amber-700 transition-colors">
                  Reports
                </h3>
                <span className="text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
                  Live
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">Analytics and circulation summary</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-amber-600 group-hover:translate-x-1 transition-all" />
        </Link>
      </div>

      {/* Recent Books Table (Screen 2 Mockup Style) */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900 tracking-tight">Recent Books</h2>
            <p className="text-xs text-gray-500 mt-0.5">Recently registered volumes in the collection</p>
          </div>
          <Link
            to="/librarian/books"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1"
          >
            <span>View All</span>
            <span>→</span>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[500px]">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/70 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                <th className="py-3 px-5">Book</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-center">Copies</th>
                <th className="py-3 px-4 text-center">Available</th>
                <th className="py-3 px-5 text-right">Added</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <tr key={idx}>
                    <td className="py-3 px-5"><Skeleton className="h-8 w-48" /></td>
                    <td className="py-3 px-4"><Skeleton className="h-5 w-24" /></td>
                    <td className="py-3 px-4 text-center"><Skeleton className="h-5 w-8 mx-auto" /></td>
                    <td className="py-3 px-4 text-center"><Skeleton className="h-5 w-8 mx-auto" /></td>
                    <td className="py-3 px-5 text-right"><Skeleton className="h-5 w-20 ml-auto" /></td>
                  </tr>
                ))
              ) : recentBooks.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-500">
                    No books catalogued yet.
                  </td>
                </tr>
              ) : (
                recentBooks.map((book) => (
                  <tr
                    key={book._id}
                    onClick={() => navigate(`/books/${book._id}`)}
                    className="hover:bg-gray-50/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <img
                          src={getBookCoverAsset(book)}
                          alt=""
                          className="w-8 h-11 object-cover rounded bg-gray-100 shadow-xs shrink-0"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = getBookCoverAsset(book);
                          }}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-gray-900 truncate">{book.title}</p>
                          <p className="text-[11px] text-gray-500 truncate">{book.author}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-xs font-medium text-gray-700 bg-gray-100 px-2 py-0.5 rounded">
                        {book.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-medium text-gray-900">
                      {book.totalCopies}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold">
                      <span className={book.availableCopies > 0 ? 'text-emerald-700' : 'text-red-600'}>
                        {book.availableCopies}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right text-gray-500 font-mono text-[11px]">
                      {formatDate(book.createdAt)}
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

