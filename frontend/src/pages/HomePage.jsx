import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { bookService } from '../services/bookService';
import { useAuth } from '../context/AuthContext';
import { BookCard } from '../components/catalogue/BookCard';
import {
  Search,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  Clock,
  CheckCircle2,
  Calendar,
  Layers,
} from 'lucide-react';
import { Button } from '../components/common/Button';

export const HomePage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isLibrarian, isAdmin } = useAuth();
  const [featuredBooks, setFeaturedBooks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const res = await bookService.getBooks({ page: 1, limit: 50 });
        if (res.success && res.data?.books) {
          const canonicalOrder = [
            'clean code',
            'everyday things',
            'atomic habits',
            'thinking, fast',
            'dune',
          ];

          const sorted = [...res.data.books].sort((a, b) => {
            const aTitle = a.title.toLowerCase();
            const bTitle = b.title.toLowerCase();
            const aIndex = canonicalOrder.findIndex((k) => aTitle.includes(k));
            const bIndex = canonicalOrder.findIndex((k) => bTitle.includes(k));
            if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
            if (aIndex !== -1) return -1;
            if (bIndex !== -1) return 1;
            return 0;
          });

          setFeaturedBooks(sorted.slice(0, 5));
        }
      } catch (err) {
        console.error('Failed to load featured books for landing page:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchFeatured();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/catalogue?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/catalogue');
    }
  };

  const disciplineShortcuts = [
    'Computer Science',
    'Mathematics',
    'Physics',
    'Literature',
    'History',
  ];

  return (
    <div className="w-full bg-white text-slate-900">
      {/* 1. Primary Institutional Search & Hero Header */}
      <section className="bg-slate-50 border-b border-slate-200 py-10 sm:py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Column: Heading, Description, and Quick Search */}
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-200/70 text-slate-700 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-700" />
                <span>University Library &amp; Archival Ledger</span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
                Academic Catalogue &amp; Circulation
              </h1>

              <p className="text-sm text-slate-600 max-w-xl leading-relaxed">
                Search verified university collections, inspect shelf coordinates across campus stacks, and manage borrowing records with real-time availability.
              </p>

              {/* Instant Catalogue Search Bar */}
              <form onSubmit={handleSearchSubmit} className="pt-2">
                <div className="flex flex-col sm:flex-row items-stretch gap-2 max-w-xl">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by title, author, or ISBN..."
                      className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700 transition-all font-sans"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    className="bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold px-5 py-2.5 rounded-xl shrink-0"
                  >
                    Search Catalogue
                  </Button>
                </div>

                {/* Quick Discipline Shortcuts */}
                <div className="flex flex-wrap items-center gap-1.5 mt-3 text-xs text-slate-500">
                  <span className="font-medium mr-1">Disciplines:</span>
                  {disciplineShortcuts.map((disc) => (
                    <button
                      key={disc}
                      type="button"
                      onClick={() => navigate(`/catalogue?category=${encodeURIComponent(disc)}`)}
                      className="px-2.5 py-0.5 rounded bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      {disc}
                    </button>
                  ))}
                </div>
              </form>
            </div>

            {/* Right Column: Institutional Rules & Desk Ledger Summary */}
            <div className="lg:col-span-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Circulation Standards
                  </h2>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    Campus Library Policies
                  </p>
                </div>

                <div className="space-y-3 text-xs text-slate-600">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-900">Borrowing Limit:</span>
                      <p className="text-slate-500 mt-0.5">Up to 3 active physical titles per registered member.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-900">14-Day Loan Period:</span>
                      <p className="text-slate-500 mt-0.5">Extendable up to 2 times unless another patron has reserved the title.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Calendar className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-900">Overdue Policy:</span>
                      <p className="text-slate-500 mt-0.5">₹5 daily fine rate calculated automatically upon return or settlement.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Layers className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-900">FIFO Reservations:</span>
                      <p className="text-slate-500 mt-0.5">Automatic waitlist with 48-hour pickup window upon return.</p>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <Link
                    to={
                      isAdmin
                        ? '/admin/dashboard'
                        : isLibrarian
                        ? '/circulation'
                        : isAuthenticated
                        ? '/member/dashboard'
                        : '/login'
                    }
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors"
                  >
                    <span>
                      {isAdmin
                        ? 'Open Administrator Reports'
                        : isLibrarian
                        ? 'Open Circulation Workbench'
                        : isAuthenticated
                        ? 'Open Member Dashboard'
                        : 'Sign In to Your Account'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Institutional Holdings */}
      <section className="py-12 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
              Featured Holdings
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Standard reference texts available in the university library
            </p>
          </div>
          <Link
            to="/catalogue"
            className="text-xs font-semibold text-blue-700 hover:text-blue-800 flex items-center gap-1 group"
          >
            <span>View Full Catalogue</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl border border-slate-200 p-3 space-y-3 animate-pulse">
                <div className="aspect-3/4 bg-slate-100 rounded-lg" />
                <div className="h-4 bg-slate-100 rounded w-3/4" />
                <div className="h-3 bg-slate-100 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {featuredBooks.map((book) => (
              <BookCard
                key={`home-${book._id}`}
                book={book}
                onInspect={() => navigate(`/books/${book._id}`)}
                isStaff={false}
              />
            ))}
          </div>
        )}
      </section>

      {/* 3. System Architecture & Technical Specifications */}
      <section className="py-12 bg-slate-50 border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="mb-8">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
              Institutional Capabilities &amp; Verification
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Architectural mechanisms governing inventory consistency, role security, and background operations
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-2.5">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Concurrency Protection
              </h3>
              <p className="text-sm font-bold text-slate-900">
                ACID Inventory Decrements
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Mongoose transaction sessions execute atomic filter guards on <code>availableCopies &gt; 0</code>, eliminating overselling race conditions when multiple patrons check out the final physical copy simultaneously.
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-2.5">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Access Authorization
              </h3>
              <p className="text-sm font-bold text-slate-900">
                Route-Level RBAC Middleware
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Cryptographic JWT token validation coupled with role allowlists protects catalogue mutations, fine settlements, and reporting. All endpoints verify permissions server-side rather than relying on UI element hiding.
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-2.5">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Automated Maintenance
              </h3>
              <p className="text-sm font-bold text-slate-900">
                Daily Cron &amp; Webhook Sweeps
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Scheduled background jobs process overdue loan penalties, dispatch reminder emails, and expire unclaimed 48-hour holds, with external webhook trigger support for ephemeral cloud deployments.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
