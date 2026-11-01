import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { bookService } from '../services/bookService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { Search, Plus, Edit3, Trash2, MapPin, ChevronLeft, ChevronRight, ChevronDown, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '../components/common/Button';
import { DeleteBookDialog } from '../components/catalogue/DeleteBookDialog';
import { Skeleton } from '../components/common/Skeleton';
import { getBookCoverAsset } from '../utils/covers';

export const ManageBooksPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [categoriesList, setCategoriesList] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Deletion modal state
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingBook, setDeletingBook] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 250);

  const fetchBooks = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit: 12,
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
      setError(err.message || 'Failed to load catalogue inventory');
    } finally {
      setIsLoading(false);
    }
  }, [page, debouncedSearch, category, availableOnly]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, category, availableOnly]);

  const handleOpenDelete = (book) => {
    setDeletingBook(book);
    setIsDeleteOpen(true);
  };

  const handleDeleteConfirm = async (bookId) => {
    setIsDeleting(true);
    try {
      await bookService.deleteBook(bookId);
      showToast('Book removed from catalogue', 'success');
      setIsDeleteOpen(false);
      setDeletingBook(null);
      fetchBooks();
    } catch (err) {
      showToast(err.message || 'Failed to delete book', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const newBookPath = user?.role === 'admin' ? '/admin/books/new' : '/librarian/books/new';
  const getEditPath = (bookId) =>
    user?.role === 'admin' ? `/admin/books/${bookId}/edit` : `/librarian/books/${bookId}/edit`;

  return (
    <div className="w-full bg-slate-50 min-h-screen pb-20 text-slate-900">
      {/* Header */}
      <section className="bg-white border-b border-slate-200 py-6 sm:py-8 mb-8 select-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Catalogue &amp; Holdings Inventory
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Review, edit, and audit collection holdings and shelf coordinates across campus stacks.
            </p>
          </div>

          <Link to={newBookPath}>
            <Button
              variant="primary"
              size="md"
              className="rounded-xl font-semibold bg-blue-700 hover:bg-blue-800 text-white shadow-2xs gap-1.5"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Catalogue New Book</span>
            </Button>
          </Link>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Screen 6 Search & Category Filter Bar */}
        <div className="bg-white rounded-2xl border border-gray-200 p-3 sm:p-4 shadow-xs mb-6 space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Search Field */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by title, author, ISBN..."
                className="w-full bg-gray-50/70 hover:bg-gray-50 focus:bg-white text-gray-900 text-sm rounded-xl pl-10 pr-9 py-2.5 border border-gray-200 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10 transition-all placeholder:text-gray-400"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5 rounded-full"
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            {/* Availability Dropdown */}
            <div className="relative shrink-0">
              <select
                value={availableOnly ? 'available' : 'all'}
                onChange={(e) => setAvailableOnly(e.target.value === 'available')}
                className="appearance-none bg-gray-50 hover:bg-gray-100 text-gray-800 text-xs sm:text-sm font-semibold rounded-xl pl-3.5 pr-8 py-2.5 border border-gray-200 focus:outline-none focus:border-blue-600 cursor-pointer transition-colors"
              >
                <option value="all">Availability: All</option>
                <option value="available">Availability: In-Stock</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
          </div>

          {/* Category Pills (Screen 6 Style) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
            <button
              type="button"
              onClick={() => setCategory('All')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all select-none ${
                category === 'All'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-gray-100/80 text-gray-700 hover:bg-gray-200 hover:text-gray-900'
              }`}
            >
              All
            </button>

            {categoriesList.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all select-none ${
                  category === cat
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-gray-100/80 text-gray-700 hover:bg-gray-200 hover:text-gray-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

      {/* Error Alert */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between text-xs text-red-700">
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

      {/* Screen 6 Inventory Management Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[620px]">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/70 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                <th className="py-3 px-5">Book</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-center">Copies</th>
                <th className="py-3 px-4 text-center">Available</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx}>
                    <td className="py-3 px-5"><Skeleton className="h-8 w-52" /></td>
                    <td className="py-3 px-4"><Skeleton className="h-5 w-24" /></td>
                    <td className="py-3 px-4 text-center"><Skeleton className="h-5 w-8 mx-auto" /></td>
                    <td className="py-3 px-4 text-center"><Skeleton className="h-5 w-8 mx-auto" /></td>
                    <td className="py-3 px-4"><Skeleton className="h-5 w-20" /></td>
                    <td className="py-3 px-5 text-right"><Skeleton className="h-5 w-16 ml-auto" /></td>
                  </tr>
                ))
              ) : books.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-500">
                    No books found matching criteria.
                  </td>
                </tr>
              ) : (
                books.map((book) => (
                  <tr key={book._id} className="hover:bg-gray-50/80 transition-colors">
                    {/* Book Cover + Title + Author */}
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <img
                          src={getBookCoverAsset(book)}
                          alt=""
                          className="w-8 h-11 object-cover rounded bg-gray-100 shadow-xs shrink-0 cursor-pointer"
                          onClick={() => navigate(`/books/${book._id}`)}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = getBookCoverAsset(book);
                          }}
                        />
                        <div className="min-w-0">
                          <p
                            className="text-xs font-bold text-gray-900 truncate hover:text-blue-600 cursor-pointer"
                            onClick={() => navigate(`/books/${book._id}`)}
                          >
                            {book.title}
                          </p>
                          <p className="text-[11px] text-gray-500 truncate">{book.author}</p>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3 px-4">
                      <span className="text-xs font-medium text-gray-700 bg-gray-100 px-2 py-0.5 rounded">
                        {book.category}
                      </span>
                    </td>

                    {/* Total Copies */}
                    <td className="py-3 px-4 text-center font-mono font-medium text-gray-900">
                      {book.totalCopies}
                    </td>

                    {/* Available Copies */}
                    <td className="py-3 px-4 text-center font-mono font-bold">
                      <span className={book.availableCopies > 0 ? 'text-gray-900' : 'text-red-600'}>
                        {book.availableCopies}
                      </span>
                    </td>

                    {/* Location */}
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-gray-700 bg-gray-100/80 px-2 py-0.5 rounded">
                        <MapPin className="w-3 h-3 text-gray-400" />
                        <span>{book.shelfLocation}</span>
                      </span>
                    </td>

                    {/* Actions: Edit & Delete (Screen 6 Style) */}
                    <td className="py-3 px-5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={getEditPath(book._id)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          title="Edit book"
                          aria-label={`Edit ${book.title}`}
                        >
                          <Edit3 className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleOpenDelete(book)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Delete book"
                          aria-label={`Delete ${book.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {pagination.pages > 1 && (
          <div className="p-4 border-t border-gray-100 flex items-center justify-between text-xs">
            <span className="text-gray-500">
              Page <strong className="text-gray-900 font-semibold">{pagination.page}</strong> of{' '}
              <strong className="text-gray-900 font-semibold">{pagination.pages}</strong> ({pagination.total} total)
            </span>

            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1 || isLoading}
                className="gap-1 text-xs"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                disabled={page >= pagination.pages || isLoading}
                className="gap-1 text-xs"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Dialog */}
      <DeleteBookDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        book={deletingBook}
        isLoading={isDeleting}
      />
      </div>
    </div>
  );
};

