import React, { useState, useEffect, useCallback } from 'react';
import { bookService } from '../services/bookService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { StatCard } from '../components/dashboard/StatCard';
import { BookFilterBar } from '../components/catalogue/BookFilterBar';
import { BookGrid } from '../components/catalogue/BookGrid';
import { BookTable } from '../components/catalogue/BookTable';
import { BookCard } from '../components/catalogue/BookCard';
import { BookFormModal } from '../components/catalogue/BookFormModal';
import { BookDetailDrawer } from '../components/catalogue/BookDetailDrawer';
import { DeleteBookDialog } from '../components/catalogue/DeleteBookDialog';
import { ChevronLeft, ChevronRight, AlertCircle, RefreshCw, Sparkles, BookOpen } from 'lucide-react';
import { Button } from '../components/common/Button';

export const DashboardPage = () => {
  const { isStaff } = useAuth();
  const { showToast } = useToast();

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 250);

  // Data State
  const [books, setBooks] = useState([]);
  const [allShelfBooks, setAllShelfBooks] = useState([]);
  const [stats, setStats] = useState({
    totalTitles: 0,
    totalVolumes: 0,
    availableCopies: 0,
    categoriesCount: 0,
  });
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [categoriesList, setCategoriesList] = useState([]);

  // Loading & Error States
  const [isLoadingBooks, setIsLoadingBooks] = useState(true);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [error, setError] = useState(null);

  // Modal / Drawer State
  const [selectedBook, setSelectedBook] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingBook, setDeletingBook] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch Live Dashboard Stats
  const fetchStats = useCallback(async () => {
    setIsLoadingStats(true);
    try {
      const res = await bookService.getStats();
      if (res.success) {
        setStats(res.data);
      }
    } catch (err) {
      console.error('Failed to load stats:', err);
    } finally {
      setIsLoadingStats(false);
    }
  }, []);

  // Fetch Books with Search & Filters
  const fetchBooks = useCallback(async () => {
    setIsLoadingBooks(true);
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
        setBooks(res.data.books);
        setPagination(res.data.pagination);

        if (category === 'All' && !debouncedSearch) {
          const uniqueCats = Array.from(new Set(res.data.books.map((b) => b.category)));
          setCategoriesList((prev) => (prev.length > 0 ? prev : uniqueCats));
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to load books from catalogue');
    } finally {
      setIsLoadingBooks(false);
    }
  }, [page, debouncedSearch, category, availableOnly]);

  // Load a subset of real catalogue books for featured horizontal shelves
  const fetchShelfBooks = useCallback(async () => {
    try {
      const res = await bookService.getBooks({ page: 1, limit: 25 });
      if (res.success && res.data?.books) {
        setAllShelfBooks(res.data.books);
      }
    } catch (err) {
      console.error('Failed to load shelf books:', err);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    fetchShelfBooks();
  }, [fetchStats, fetchShelfBooks]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  // Reset pagination when search or filters update
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, category, availableOnly]);

  const handleInspect = (book) => {
    setSelectedBook(book);
    setIsDetailOpen(true);
  };

  const handleOpenAdd = () => {
    setEditingBook(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (book) => {
    setEditingBook(book);
    setIsFormOpen(true);
  };

  const handleOpenDelete = (book) => {
    setDeletingBook(book);
    setIsDeleteOpen(true);
  };

  const handleFormSubmit = async (formData) => {
    setIsSubmitting(true);
    try {
      if (editingBook) {
        const res = await bookService.updateBook(editingBook._id, formData);
        showToast(res.message || 'Book details updated', 'success');
      } else {
        const res = await bookService.createBook(formData);
        showToast(res.message || 'Book added to catalogue', 'success');
      }
      setIsFormOpen(false);
      fetchBooks();
      fetchStats();
      fetchShelfBooks();
    } catch (err) {
      showToast(err.message || 'Operation failed', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async (bookId) => {
    setIsSubmitting(true);
    try {
      const res = await bookService.deleteBook(bookId);
      showToast(res.message || 'Book removed from catalogue', 'success');
      setIsDeleteOpen(false);
      setDeletingBook(null);
      fetchBooks();
      fetchStats();
      fetchShelfBooks();
    } catch (err) {
      showToast(err.message || 'Failed to delete book', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setCategory('All');
    setAvailableOnly(false);
    setPage(1);
  };

  // Derive real featured shelf subsets from actual database records
  const techBooks = allShelfBooks.filter(
    (b) => b.category === 'Technology' || b.category === 'Computer Science'
  ).slice(0, 4);

  const litBooks = allShelfBooks.filter(
    (b) => b.category === 'Literature' || b.category === 'Philosophy'
  ).slice(0, 4);

  const isBrowsingAll = category === 'All' && !debouncedSearch && !availableOnly && page === 1;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-16">
      {/* Proportionate Bookstore Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900">
            Library Catalogue & Holdings
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-2xl">
            Browse our university collection, check real-time volume availability, and discover books across disciplines.
          </p>
        </div>
      </div>

      {/* Restrained Institutional Summary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <StatCard
          label="Total Titles"
          value={stats.totalTitles}
          detail="Catalogued records"
          isLoading={isLoadingStats}
        />
        <StatCard
          label="Total Volumes"
          value={stats.totalVolumes}
          detail="Physical accession copies"
          isLoading={isLoadingStats}
        />
        <StatCard
          label="Available Copies"
          value={stats.availableCopies}
          detail="In-stock for loan"
          isLoading={isLoadingStats}
        />
        <StatCard
          label="Disciplines"
          value={stats.categoriesCount}
          detail="Academic departments"
          isLoading={isLoadingStats}
        />
      </div>

      {/* Prominent Search & Category Filter Bar */}
      <BookFilterBar
        search={search}
        setSearch={setSearch}
        category={category}
        setCategory={setCategory}
        availableOnly={availableOnly}
        setAvailableOnly={setAvailableOnly}
        viewMode={viewMode}
        setViewMode={setViewMode}
        categories={categoriesList}
        onAddBook={handleOpenAdd}
        isStaff={isStaff}
      />

      {/* Error Alert */}
      {error && (
        <div className="mb-6 p-3.5 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between text-xs text-red-700">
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

      {/* Optional Curated Bookstore Shelves (Only displayed when browsing default collection) */}
      {isBrowsingAll && techBooks.length > 0 && (
        <section className="mb-10 pt-2 border-t border-gray-200">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-700" />
              <h2 className="text-sm sm:text-base font-bold text-gray-900 tracking-tight">
                Featured in Technology & Computing
              </h2>
            </div>
            <button
              onClick={() => setCategory('Technology')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 hover:underline"
            >
              Explore Category →
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {techBooks.map((book) => (
              <BookCard
                key={`shelf-tech-${book._id}`}
                book={book}
                onInspect={handleInspect}
                onEdit={handleOpenEdit}
                onDelete={handleOpenDelete}
                isStaff={isStaff}
              />
            ))}
          </div>
        </section>
      )}

      {isBrowsingAll && litBooks.length > 0 && (
        <section className="mb-10">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-700" />
              <h2 className="text-sm sm:text-base font-bold text-gray-900 tracking-tight">
                Literature, Philosophy & Humanities
              </h2>
            </div>
            <button
              onClick={() => setCategory('Literature')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 hover:underline"
            >
              Explore Category →
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {litBooks.map((book) => (
              <BookCard
                key={`shelf-lit-${book._id}`}
                book={book}
                onInspect={handleInspect}
                onEdit={handleOpenEdit}
                onDelete={handleOpenDelete}
                isStaff={isStaff}
              />
            ))}
          </div>
        </section>
      )}

      {/* Main Complete Collection Section */}
      <section className={isBrowsingAll ? 'pt-4 border-t border-gray-200' : ''}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm sm:text-base font-bold text-gray-900 tracking-tight">
            {category === 'All' ? 'Complete Library Collection' : `${category} Collection`}
          </h2>
          <span className="text-xs text-gray-500 font-medium">
            Showing {books.length} of {pagination.total} titles
          </span>
        </div>

        {viewMode === 'grid' ? (
          <BookGrid
            books={books}
            isLoading={isLoadingBooks}
            onInspect={handleInspect}
            onEdit={handleOpenEdit}
            onDelete={handleOpenDelete}
            isStaff={isStaff}
            onResetFilters={handleResetFilters}
          />
        ) : (
          <BookTable
            books={books}
            onInspect={handleInspect}
            onEdit={handleOpenEdit}
            onDelete={handleOpenDelete}
            isStaff={isStaff}
          />
        )}
      </section>

      {/* Pagination Controls */}
      {pagination.pages > 1 && (
        <div className="mt-8 flex items-center justify-between border-t border-gray-200 pt-4 text-xs">
          <span className="text-gray-500">
            Page <strong className="text-gray-900 font-semibold">{pagination.page}</strong> of <strong className="text-gray-900 font-semibold">{pagination.pages}</strong> ({pagination.total} titles total)
          </span>

          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || isLoadingBooks}
              className="gap-1 text-xs"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
              disabled={page >= pagination.pages || isLoadingBooks}
              className="gap-1 text-xs"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Inspection Drawer */}
      <BookDetailDrawer
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        book={selectedBook}
        onEdit={handleOpenEdit}
        onDelete={handleOpenDelete}
        isStaff={isStaff}
      />

      {/* Create / Edit Modal */}
      <BookFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleFormSubmit}
        initialBook={editingBook}
        isLoading={isSubmitting}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteBookDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        book={deletingBook}
        isLoading={isSubmitting}
      />
    </div>
  );
};
