import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { bookService } from '../services/bookService';
import { reservationService } from '../services/reservationService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ArrowLeft, MapPin, Barcode, Calendar, Building, Layers, Heart, Edit3, Trash2, CheckCircle2, Bookmark, Clock, AlertCircle } from 'lucide-react';
import { formatISBN, formatAvailability } from '../utils/formatters';
import { Button } from '../components/common/Button';
import { DeleteBookDialog } from '../components/catalogue/DeleteBookDialog';
import { Skeleton } from '../components/common/Skeleton';
import { getBookCoverAsset } from '../utils/covers';

export const BookDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isStaff, user } = useAuth();
  const { showToast } = useToast();

  const [book, setBook] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [userReservation, setUserReservation] = useState(null);
  const [isReserving, setIsReserving] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  useEffect(() => {
    const fetchBook = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await bookService.getBookById(id);
        if (res.success && res.data?.book) {
          setBook(res.data.book);
        } else {
          setError('Book record not found');
        }
      } catch (err) {
        setError(err.message || 'Failed to load book record');
      } finally {
        setIsLoading(false);
      }
    };

    fetchBook();
  }, [id]);

  // Check if current user has an active reservation for this book
  useEffect(() => {
    if (!user || !id) return;
    const checkUserReservation = async () => {
      try {
        const res = await reservationService.getMyReservations();
        if (res.success && Array.isArray(res.data)) {
          const match = res.data.find(
            (r) =>
              (r.bookId?._id === id || r.bookId === id) &&
              ['waiting', 'notified'].includes(r.status)
          );
          if (match) setUserReservation(match);
        }
      } catch (err) {
        // Silently skip if guest or network error
      }
    };
    checkUserReservation();
  }, [user, id]);

  const handleReserve = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/books/${id}` } });
      return;
    }
    setIsReserving(true);
    try {
      const res = await reservationService.createReservation({ bookId: id });
      if (res.success) {
        setUserReservation(res.data);
        showToast(res.message || 'Reservation placed successfully.', 'success');
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Failed to reserve title.';
      showToast(msg, 'error');
    } finally {
      setIsReserving(false);
    }
  };

  const handleCancelReservation = async () => {
    if (!userReservation) return;
    setIsCancelling(true);
    try {
      const res = await reservationService.cancelReservation(userReservation._id);
      if (res.success) {
        setUserReservation(null);
        showToast('Reservation cancelled. Queue positions updated.', 'info');
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Failed to cancel reservation.';
      showToast(msg, 'error');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleDeleteConfirm = async (bookId) => {
    setIsDeleting(true);
    try {
      await bookService.deleteBook(bookId);
      showToast('Book removed from catalogue', 'success');
      navigate(user?.role === 'admin' ? '/admin/books' : '/librarian/books');
    } catch (err) {
      showToast(err.message || 'Failed to delete book', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <Skeleton className="h-6 w-32 mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 bg-white rounded-2xl border border-slate-200 p-8 shadow-2xs">
          <div className="md:col-span-5"><Skeleton className="aspect-[2/3] w-full rounded-xl" /></div>
          <div className="md:col-span-7 space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="max-w-md mx-auto py-12 px-4">
        <div className="p-8 bg-white border border-slate-200 rounded-2xl text-center shadow-2xs">
          <h2 className="text-lg font-bold text-slate-900 mb-2">Book Not Found</h2>
          <p className="text-xs text-slate-500 mb-6">
            The requested bibliographic record does not exist or has been removed.
          </p>
          <Link to="/catalogue">
            <Button variant="primary" size="sm">
              Return to Catalogue
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const availability = formatAvailability(book.availableCopies, book.totalCopies);
  const editPath = user?.role === 'admin' ? `/admin/books/${book._id}/edit` : `/librarian/books/${book._id}/edit`;

  return (
    <div className="w-full bg-slate-50 min-h-screen pb-20 text-slate-900">
      {/* Top Breadcrumb & Actions Bar */}
      <section className="bg-white border-b border-slate-200 py-4 mb-6">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 select-none">
          <Link
            to="/catalogue"
            className="inline-flex items-center gap-2 text-xs font-semibold text-gray-600 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Catalogue</span>
          </Link>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* Screen 4 Main Book Details Card */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-10 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-12 items-start">
          {/* Left Column: Prominent Book Cover (Screen 4 Style) */}
          <div className="md:col-span-5">
            <div className="relative w-full max-w-[280px] sm:max-w-[320px] mx-auto aspect-[3/4] rounded-2xl overflow-hidden bg-gray-100 shadow-lg border border-gray-200/80">
              <img
                src={getBookCoverAsset(book)}
                alt={`Cover of ${book.title}`}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = getBookCoverAsset({ title: book.title, author: book.author, category: book.category });
                }}
              />
              <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/25 via-black/10 to-transparent pointer-events-none" />
            </div>
          </div>

          {/* Right Column: Bibliographic Details & Availability */}
          <div className="md:col-span-7 flex flex-col justify-between space-y-6">
            <div>
              {/* Category / Discipline Tags */}
              <div className="flex flex-wrap items-center gap-1.5 mb-3">
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                  {book.category}
                </span>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-gray-100 text-gray-700">
                  Physical Holding
                </span>
              </div>

              {/* Title & Author */}
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900 leading-tight">
                {book.title}
              </h1>
              <p className="text-sm font-medium text-gray-600 mt-1.5">
                by <strong className="text-gray-900 font-semibold">{book.author}</strong>
              </p>

              {/* Bibliographic Metadata Table */}
              <div className="mt-6 divide-y divide-gray-100 border-y border-gray-100 text-xs">
                <div className="py-3 flex items-center justify-between">
                  <span className="text-gray-500 font-medium">ISBN</span>
                  <span className="font-mono font-bold text-gray-900">{formatISBN(book.isbn)}</span>
                </div>

                <div className="py-3 flex items-center justify-between">
                  <span className="text-gray-500 font-medium">Publisher</span>
                  <span className="text-gray-900 font-medium">{book.publisher || 'Academic Library Press'}</span>
                </div>

                <div className="py-3 flex items-center justify-between">
                  <span className="text-gray-500 font-medium">Published</span>
                  <span className="text-gray-900 font-medium">{book.publishedYear || '2024'}</span>
                </div>

                <div className="py-3 flex items-center justify-between">
                  <span className="text-gray-500 font-medium">Shelf Location</span>
                  <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-100 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-blue-600" />
                    <span>{book.shelfLocation}</span>
                  </span>
                </div>
              </div>

              {/* Availability Banner */}
              <div
                className={`mt-6 border rounded-2xl p-4 flex items-center justify-between ${
                  availability.inStock
                    ? 'bg-emerald-50/80 border-emerald-200/80'
                    : 'bg-amber-50/80 border-amber-200/80'
                }`}
              >
                <div>
                  <div
                    className={`text-[11px] font-semibold uppercase tracking-wider mb-0.5 ${
                      availability.inStock ? 'text-emerald-800' : 'text-amber-800'
                    }`}
                  >
                    Inventory &amp; Holdings
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        availability.inStock ? 'bg-emerald-600' : 'bg-red-600'
                      }`}
                    />
                    <span
                      className={`text-sm font-bold ${
                        availability.inStock ? 'text-emerald-900' : 'text-amber-950'
                      }`}
                    >
                      {book.availableCopies} of {book.totalCopies} copies currently on shelf
                    </span>
                  </div>
                </div>

                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                    availability.inStock
                      ? 'text-emerald-700 bg-white/80 border-emerald-200'
                      : 'text-amber-800 bg-white/80 border-amber-200'
                  }`}
                >
                  {availability.inStock ? 'Available for Loan' : 'All Copies Checked Out'}
                </span>
              </div>

              {/* Zero-Stock Reservation Panel */}
              {book.availableCopies === 0 && (
                <div className="mt-4 p-4 rounded-2xl border border-blue-200 bg-blue-50/60 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-bold text-blue-900">
                        Title Waitlist &amp; Reservation Queue
                      </h4>
                      <p className="text-[11px] text-blue-700 mt-0.5 leading-relaxed">
                        This title is currently held by other borrowers. Join the automated FIFO reservation queue to be notified as soon as a copy is checked in at the circulation desk.
                      </p>
                    </div>
                  </div>

                  {userReservation ? (
                    <div className="p-3 bg-white rounded-xl border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-900">
                            Your Waitlist Status:
                          </span>
                          <span
                            className={`font-semibold px-2 py-0.5 rounded-md text-[11px] ${
                              userReservation.status === 'notified'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {userReservation.status === 'notified'
                              ? 'Ready for Pickup (On Hold)'
                              : `Position #${userReservation.position} in Queue`}
                          </span>
                        </div>
                        {userReservation.expiresAt && userReservation.status === 'notified' && (
                          <p className="text-[11px] text-emerald-700 font-medium mt-1">
                            Hold reserved until {new Date(userReservation.expiresAt).toLocaleDateString()}. Visit the circulation desk.
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleCancelReservation}
                        disabled={isCancelling}
                        className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        {isCancelling ? 'Cancelling...' : 'Cancel Reservation'}
                      </button>
                    </div>
                  ) : (
                    <div>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={handleReserve}
                        disabled={isReserving}
                        className="w-full sm:w-auto font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-xl py-2 px-4 text-xs shadow-xs"
                      >
                        {isReserving ? (
                          'Placing Reservation...'
                        ) : (
                          <span className="flex items-center gap-1.5">
                            <Bookmark className="w-3.5 h-3.5" />
                            <span>Reserve This Title (Join Queue)</span>
                          </span>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-wrap items-center gap-2.5 sm:gap-3">
              <Button
                variant="accent"
                size="md"
                onClick={() => navigate('/catalogue')}
                className="flex-1 font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 py-2.5 text-sm"
              >
                View in Catalogue
              </Button>

              <button
                type="button"
                onClick={() => {
                  setIsSaved(!isSaved);
                  showToast(isSaved ? 'Removed from saved' : 'Added to saved list', 'info');
                }}
                className={`p-2.5 rounded-xl border transition-colors ${
                  isSaved
                    ? 'bg-rose-50 border-rose-200 text-rose-600'
                    : 'bg-white border-gray-200 text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                }`}
                title="Save book"
                aria-label="Save to favorites"
              >
                <Heart className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
              </button>

              {/* Staff Edit / Delete Shortcuts */}
              {isStaff && (
                <>
                  <Link to={editPath}>
                    <Button variant="secondary" size="md" className="rounded-xl gap-1.5 text-xs font-semibold">
                      <Edit3 className="w-4 h-4 text-blue-600" />
                      <span>Edit</span>
                    </Button>
                  </Link>
                  <Button
                    variant="danger"
                    size="md"
                    onClick={() => setIsDeleteOpen(true)}
                    className="rounded-xl gap-1.5 text-xs font-semibold"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Delete Dialog */}
      <DeleteBookDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        book={book}
        isLoading={isDeleting}
      />
      </div>
    </div>
  );
};

