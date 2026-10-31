import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookService } from '../services/bookService';
import { useDebounce } from '../hooks/useDebounce';
import { BookCard } from '../components/catalogue/BookCard';
import {
  Search,
  SlidersHorizontal,
  ChevronDown,
  AlertCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Layers,
  CheckCircle2,
  Tag,
  ArrowRight,
  Check,
  Filter,
  X,
} from 'lucide-react';
import { Button } from '../components/common/Button';

export const CataloguePage = () => {
  const navigate = useNavigate();

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sortBy, setSortBy] = useState('relevance');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 250);

  // Data State
  const [books, setBooks] = useState([]);
  const [featuredBooks, setFeaturedBooks] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [availableCategories, setAvailableCategories] = useState([]);
  const [categoriesWithCounts, setCategoriesWithCounts] = useState([]);
  const [stats, setStats] = useState({
    totalTitles: 0,
    totalVolumes: 0,
    availableCopies: 0,
    categoriesCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Liquid Glass Category Menu State
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const [categoryMenuSearch, setCategoryMenuSearch] = useState('');
  const categoryMenuRef = useRef(null);

  // Derive prominent quick-filter category pills dynamically from the database:
  // Takes the top categories from MongoDB Atlas (not hardcoded on client side)
  const FEATURED_CATEGORIES = useMemo(() => {
    return availableCategories.slice(0, 3);
  }, [availableCategories]);

  // All database categories excluding 'All'
  const allCategoriesList = availableCategories.filter((c) => c !== 'All');

  // Search-filtered list inside the Liquid Glass popup menu
  const menuFilteredCategories = allCategoriesList.filter((cat) =>
    cat.toLowerCase().includes(categoryMenuSearch.toLowerCase().trim())
  );

  const isCurrentInFeatured = category === 'All' || FEATURED_CATEGORIES.includes(category);

  // Close popup menu on outside click or Escape key
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(e.target)) {
        setIsCategoryMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsCategoryMenuOpen(false);
      }
    };
    if (isCategoryMenuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isCategoryMenuOpen]);

  // Load Inventory Stats & Real Database Categories
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await bookService.getStats();
        if (res.success && res.data) {
          setStats(res.data);
          if (Array.isArray(res.data.categories) && res.data.categories.length > 0) {
            setAvailableCategories(res.data.categories);
          }
          if (Array.isArray(res.data.categoriesWithCounts)) {
            setCategoriesWithCounts(res.data.categoriesWithCounts);
          }
        }
      } catch (err) {
        console.error('Failed to load catalogue stats:', err);
      }
    };
    fetchStats();
  }, []);

  // Fetch Books with Search, Filters, and Pagination
  const fetchBooks = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit: 15,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (category !== 'All') params.category = category;
      if (availableOnly) params.available = true;

      const res = await bookService.getBooks(params);
      if (res.success) {
        let resultBooks = res.data.books;
        if (sortBy === 'title') {
          resultBooks = [...resultBooks].sort((a, b) => a.title.localeCompare(b.title));
        } else if (sortBy === 'available') {
          resultBooks = [...resultBooks].sort((a, b) => b.availableCopies - a.availableCopies);
        }
        setBooks(resultBooks);
        setPagination(res.data.pagination);
      }
    } catch (err) {
      setError(err.message || 'Failed to load books from catalogue');
    } finally {
      setIsLoading(false);
    }
  }, [page, debouncedSearch, category, availableOnly, sortBy]);

  // Fetch 5 Canonical Featured Books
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
        console.error('Failed to load featured books:', err);
      }
    };
    fetchFeatured();
  }, []);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, category, availableOnly, sortBy]);

  const handleInspect = (book) => {
    navigate(`/books/${book._id}`);
  };

  const handleResetFilters = () => {
    setSearch('');
    setCategory('All');
    setAvailableOnly(false);
    setSortBy('relevance');
    setPage(1);
  };

  const isFiltering = Boolean(debouncedSearch || category !== 'All' || availableOnly);

  return (
    <div className="w-full bg-white text-slate-900 min-h-screen pb-20">
      {/* 1. Catalogue Discovery Header */}
      <section className="bg-slate-50 border-b border-slate-200 py-6 sm:py-8 mb-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              University Library Catalogue
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              Explore university collections across disciplines, inspect physical shelf coordinates, and review copy availability.
            </p>
          </div>

          {/* Search Bar & Sliders Filter Button */}
          <div className="relative max-w-3xl">
            <div className="relative flex items-center bg-white rounded-2xl border border-gray-200 shadow-xs hover:border-gray-300 focus-within:border-blue-600 focus-within:ring-3 focus-within:ring-blue-600/10 transition-all">
              <Search className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 ml-3.5 sm:ml-4 shrink-0 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by title, author, ISBN or keyword..."
                className="w-full bg-transparent text-gray-900 text-xs sm:text-sm py-3 sm:py-3.5 px-3 focus:outline-none placeholder:text-gray-400"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="p-1 mr-1 text-gray-400 hover:text-gray-600 rounded-full"
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
              <button
                type="button"
                onClick={() => setAvailableOnly((prev) => !prev)}
                className={`p-2 mr-2 rounded-xl transition-colors ${
                  availableOnly
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                }`}
                title={availableOnly ? 'Filtering: In-Stock only' : 'Filter options'}
                aria-label="Filter options"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filter Chips Row: Category Pills on Left + Liquid Glass More Menu + Availability Dropdown on Right */}
          <div className="max-w-3xl flex items-center justify-between gap-3 text-xs select-none relative z-30">
            <div className="flex items-center gap-2 min-w-0">
              {/* Scrollable featured category pills */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 min-w-0">
                {/* All / Total Pill */}
                <button
                  type="button"
                  onClick={() => setCategory('All')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                    category === 'All'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white/90 backdrop-blur-xs text-gray-700 hover:bg-white border border-gray-200/80 shadow-2xs'
                  }`}
                >
                  All
                </button>

                {/* 3 Prominent Featured Categories */}
                {FEATURED_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                      category === cat
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white/90 backdrop-blur-xs text-gray-700 hover:bg-white border border-gray-200/80 shadow-2xs'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Liquid Glass 'More' Popover Menu Trigger (Placed OUTSIDE scroll container so it never clips) */}
              <div className="relative shrink-0" ref={categoryMenuRef}>
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => setIsCategoryMenuOpen((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                      !isCurrentInFeatured
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : isCategoryMenuOpen
                        ? 'bg-white text-blue-600 border-blue-400 shadow-sm ring-2 ring-blue-100'
                        : 'bg-white/90 backdrop-blur-xs text-gray-700 hover:bg-white border border-gray-200/80 shadow-2xs'
                    }`}
                    aria-expanded={isCategoryMenuOpen}
                    aria-haspopup="true"
                  >
                    <Filter className={`w-3 h-3 ${!isCurrentInFeatured ? 'text-white' : 'text-blue-500'}`} />
                    <span className="max-w-[130px] sm:max-w-[180px] truncate">
                      {!isCurrentInFeatured ? category : 'More'}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        isCategoryMenuOpen ? 'rotate-180' : ''
                      } ${!isCurrentInFeatured ? 'text-white' : 'text-gray-400'}`}
                    />
                  </button>

                  {/* Quick clear button if a custom category from More is selected */}
                  {!isCurrentInFeatured && (
                    <button
                      type="button"
                      onClick={() => setCategory('All')}
                      className="ml-1.5 p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
                      title="Clear category filter"
                      aria-label="Clear category filter"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Floating Apple Liquid Glass Dropdown Menu */}
                {isCategoryMenuOpen && (
                  <div
                    data-testid="category-popover-menu"
                    className="absolute left-0 max-sm:-left-14 sm:left-0 top-full mt-2 w-72 sm:w-80 rounded-2xl p-3 z-[100] category-dropdown-popover animate-in fade-in zoom-in-95 duration-150"
                    style={{
                      background: 'rgba(255, 255, 255, 0.96)',
                      backdropFilter: 'blur(24px) saturate(180%)',
                      WebkitBackdropFilter: 'blur(24px) saturate(180%)',
                      border: '1px solid rgba(229, 231, 235, 0.95)',
                      boxShadow:
                        '0 20px 45px -8px rgba(0, 0, 0, 0.16), 0 4px 12px -2px rgba(0, 0, 0, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.98)',
                    }}
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-150 text-xs">
                      <div className="font-bold text-gray-900 flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5 text-blue-600" />
                        <span>All Disciplines</span>
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 font-mono">
                          {allCategoriesList.length || stats.categoriesCount}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsCategoryMenuOpen(false)}
                        className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors"
                        aria-label="Close menu"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Filter Input inside Popover */}
                    <div className="relative mb-2">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                      <input
                        type="text"
                        value={categoryMenuSearch}
                        onChange={(e) => setCategoryMenuSearch(e.target.value)}
                        placeholder="Search disciplines..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs bg-gray-50/90 border border-gray-200/80 rounded-xl focus:outline-none focus:border-blue-500 focus:bg-white transition-all text-gray-800 placeholder:text-gray-400"
                        autoFocus
                      />
                      {categoryMenuSearch && (
                        <button
                          type="button"
                          onClick={() => setCategoryMenuSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {/* Scrollable Category Options */}
                    <div className="max-h-56 overflow-y-auto space-y-0.5 pr-1 no-scrollbar text-xs">
                      {menuFilteredCategories.length === 0 ? (
                        <div className="py-4 text-center text-xs text-gray-400">
                          No matching disciplines found
                        </div>
                      ) : (
                        menuFilteredCategories.map((cat) => {
                          const isSelected = category === cat;
                          const countObj = categoriesWithCounts.find((item) => item.name === cat);
                          const count = countObj?.count;
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => {
                                setCategory(cat);
                                setIsCategoryMenuOpen(false);
                                setCategoryMenuSearch('');
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all text-left cursor-pointer ${
                                isSelected
                                  ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200/80 shadow-2xs'
                                  : 'text-gray-700 hover:bg-gray-100/80 hover:text-gray-900'
                              }`}
                            >
                              <span className="truncate pr-2">{cat}</span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {count !== undefined && (
                                  <span className="text-[10px] text-gray-400 font-mono">
                                    {count.toLocaleString()}
                                  </span>
                                )}
                                {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>

                    {/* Footer with Reset */}
                    {category !== 'All' && (
                      <div className="pt-2 mt-2 border-t border-gray-150 flex items-center justify-between text-[11px]">
                        <span className="text-gray-500 truncate max-w-[160px]">
                          Active: <strong className="text-gray-800">{category}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setCategory('All');
                            setIsCategoryMenuOpen(false);
                          }}
                          className="text-blue-600 hover:text-blue-700 hover:underline font-semibold cursor-pointer shrink-0"
                        >
                          Reset to All
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Availability Filter Pill on Far Right */}
            <div className="relative shrink-0">
              <select
                value={availableOnly ? 'available' : 'all'}
                onChange={(e) => setAvailableOnly(e.target.value === 'available')}
                className={`appearance-none rounded-full pl-3.5 pr-7 py-1.5 text-xs font-semibold cursor-pointer transition-all border ${
                  availableOnly
                    ? 'bg-blue-50 text-blue-700 border-blue-300'
                    : 'bg-white/90 text-gray-700 border-gray-200/80 hover:bg-white shadow-2xs'
                }`}
              >
                <option value="all">Availability</option>
                <option value="available">In-Stock Only</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-10">
        {/* 2. Featured Books Row (Screen 1 & 2 Visual Target: 5 Canonical Books) */}
        {!isFiltering && (
          <section className="space-y-4">
            <div className="flex items-center justify-between select-none">
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-gray-900">
                  Featured Books
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('catalogue-holdings');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 group transition-colors"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5 sm:gap-4">
              {featuredBooks.map((book) => (
                <BookCard key={book._id} book={book} onInspect={handleInspect} />
              ))}
            </div>
          </section>
        )}

        {/* 3. Four Institutional Stat Cards (Holdings Overview) */}
        <div id="catalogue-holdings" className="space-y-4 pt-2">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white rounded-2xl border border-gray-200/90 p-4 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Total Titles</p>
                <p className="text-xl sm:text-2xl font-extrabold text-gray-900 font-mono mt-0.5">{stats.totalTitles}</p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4 stroke-[2]" />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200/90 p-4 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Total Volumes</p>
                <p className="text-xl sm:text-2xl font-extrabold text-gray-900 font-mono mt-0.5">{stats.totalVolumes}</p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4 stroke-[2]" />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200/90 p-4 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Available Copies</p>
                <p className="text-xl sm:text-2xl font-extrabold text-gray-900 font-mono mt-0.5">{stats.availableCopies}</p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4 stroke-[2]" />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200/90 p-4 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Disciplines</p>
                <p className="text-xl sm:text-2xl font-extrabold text-gray-900 font-mono mt-0.5">{stats.categoriesCount}</p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Tag className="w-4 h-4 stroke-[2]" />
              </div>
            </div>
          </div>
        </div>

        {/* 4. Complete Collection Grid & Sort Controls */}
        <section className="space-y-4">
          <div className="flex items-center justify-between text-xs select-none border-b border-gray-150 pb-3">
            <div>
              <h2 className="text-base font-bold text-gray-900">
                {isFiltering ? 'Search Results' : 'Full Catalogue Collection'}
              </h2>
              <p className="text-gray-500 text-[11px] mt-0.5">
                Showing <strong className="text-gray-900 font-semibold">{books.length}</strong> of{' '}
                <strong className="text-gray-900 font-semibold">{pagination.total}</strong> results
                {category !== 'All' && <span> in <strong>{category}</strong></span>}
                {availableOnly && <span> (in-stock only)</span>}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-gray-400 hidden sm:inline">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-gray-50 hover:bg-gray-100 text-gray-800 text-xs font-semibold rounded-lg px-2.5 py-1.5 border border-gray-200 focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                <option value="relevance">Relevance</option>
                <option value="title">Title (A-Z)</option>
                <option value="available">Availability</option>
              </select>
            </div>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center justify-between text-xs text-red-700">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
              <Button variant="ghost" size="sm" onClick={fetchBooks} className="gap-1 text-xs">
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </Button>
            </div>
          )}

          {/* Book Cards Grid */}
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5 sm:gap-4">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div key={idx} className="bg-white rounded-2xl border border-gray-100 p-3 space-y-2 animate-pulse">
                  <div className="aspect-[3/4] bg-gray-100 rounded-xl" />
                  <div className="h-4 bg-gray-100 rounded w-3/4" />
                  <div className="h-3 bg-gray-100 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : books.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-gray-150 p-8 shadow-2xs">
              <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-3 text-gray-400">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 mb-1">No Matching Titles Found</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto mb-4">
                We could not find any books matching your current search or category filter.
              </p>
              <Button variant="secondary" size="sm" onClick={handleResetFilters} className="rounded-xl">
                Reset All Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5 sm:gap-4">
              {books.map((book) => (
                <BookCard key={book._id} book={book} onInspect={handleInspect} />
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between pt-6 border-t border-gray-150 text-xs select-none">
              <p className="text-gray-500">
                Page <span className="font-semibold text-gray-900">{pagination.page}</span> of{' '}
                <span className="font-semibold text-gray-900">{pagination.pages}</span>
              </p>

              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={pagination.page <= 1}
                  className="rounded-xl gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                  disabled={pagination.page >= pagination.pages}
                  className="rounded-xl gap-1"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
