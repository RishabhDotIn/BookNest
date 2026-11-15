import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { issueService } from '../services/issueService';
import { reservationService } from '../services/reservationService';
import { bookService } from '../services/bookService';
import { getBookCoverAsset } from '../utils/covers';
import { formatDate } from '../utils/formatters';
import {
  BookOpen,
  Bookmark,
  History,
  Bell,
  ArrowRight,
  Clock,
  Compass,
  CheckCircle2,
  Calendar,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '../components/common/Button';

export const MemberDashboardPage = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [activeLoans, setActiveLoans] = useState([]);
  const [loanHistory, setLoanHistory] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [totalUnpaidFine, setTotalUnpaidFine] = useState(0);
  const [overdueCount, setOverdueCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('active'); // 'active' | 'history' | 'reservations'
  const [renewingId, setRenewingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [preferredCategories, setPreferredCategories] = useState([]);

  const loadMyData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [loansRes, reservationsRes, recRes] = await Promise.allSettled([
        issueService.getMyIssues(),
        reservationService.getMyReservations(),
        bookService.getRecommendations({ limit: 4 }),
      ]);

      if (loansRes.status === 'fulfilled' && loansRes.value?.success && loansRes.value?.data) {
        setActiveLoans(loansRes.value.data.active || []);
        setLoanHistory(loansRes.value.data.history || []);
        setTotalUnpaidFine(loansRes.value.data.totalUnpaidFine || 0);
        setOverdueCount(loansRes.value.data.overdueCount || 0);
      }

      if (reservationsRes.status === 'fulfilled' && reservationsRes.value?.success && Array.isArray(reservationsRes.value?.data)) {
        setReservations(reservationsRes.value.data);
      }

      if (recRes.status === 'fulfilled' && recRes.value?.success && recRes.value?.data) {
        setRecommendations(recRes.value.data.recommendations || []);
        setPreferredCategories(recRes.value.data.preferredCategories || []);
      }
    } catch (err) {
      console.error('Failed to load member account data:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMyData();
  }, [loadMyData]);

  const handleCancelReservation = async (reservationId, bookTitle) => {
    setCancellingId(reservationId);
    try {
      const res = await reservationService.cancelReservation(reservationId);
      if (res.success) {
        addToast({
          type: 'info',
          message: `Reservation for "${bookTitle}" cancelled. Queue positions re-indexed.`,
        });
        loadMyData();
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Failed to cancel reservation.';
      addToast({
        type: 'error',
        message: msg,
      });
    } finally {
      setCancellingId(null);
    }
  };

  const handleRenew = async (issueId, bookTitle) => {
    setRenewingId(issueId);
    try {
      const res = await issueService.renewBook(issueId);
      if (res.success) {
        addToast({
          type: 'success',
          message: `Successfully renewed "${bookTitle}" until ${formatDate(res.data.dueAt)}.`,
        });
        loadMyLoans();
      }
    } catch (err) {
      const msg = err.message || 'Failed to renew book loan.';
      addToast({
        type: 'error',
        message: msg,
      });
    } finally {
      setRenewingId(null);
    }
  };

  const firstName = user?.name ? user.name.split(' ')[0] : 'Member';

  return (
    <div className="w-full bg-slate-50 min-h-screen pb-20 text-slate-900">
      {/* Header Banner */}
      <section className="bg-white border-b border-slate-200 py-6 sm:py-8 mb-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Member Account &amp; Loans
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Manage your active checkouts, track return deadlines, and monitor account standing.
              </p>
            </div>
            <div className="text-xs text-slate-600 font-mono bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 self-start sm:self-auto">
              Patron ID: {user?.memberId || 'N/A'}
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Reservation Hold Ready Notice Banner */}
        {reservations.some((r) => r.status === 'notified') && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-start justify-between gap-3 shadow-2xs">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm">
                <span className="font-bold">Reserved Title Ready for Pickup!</span>{' '}
                A physical copy of{' '}
                <strong className="font-semibold">
                  "{reservations.find((r) => r.status === 'notified')?.bookId?.title || 'your reserved book'}"
                </strong>{' '}
                has arrived and is held for you at the circulation desk. Please collect it before the 48-hour hold window expires.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('reservations')}
              className="text-xs font-semibold text-emerald-800 underline hover:text-emerald-950 shrink-0 cursor-pointer"
            >
              View Hold &rarr;
            </button>
          </div>
        )}

        {/* Outstanding Fine Notice Banner */}
        {totalUnpaidFine > 0 && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm">
              <span className="font-bold">Outstanding Fine Balance:</span> You have ₹{totalUnpaidFine} in unpaid late penalties across your borrowing records. Please visit the circulation desk to return overdue books and clear your dues.
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Left Column: Role Navigation Sidebar */}
          <aside className="md:col-span-3 space-y-1 bg-white rounded-2xl border border-gray-200 p-3 shadow-xs select-none">
            <div className="px-3 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
              Member Portal
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('active')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'active'
                  ? 'bg-blue-50 text-blue-700 shadow-2xs'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Current Loans ({activeLoans.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-blue-50 text-blue-700 shadow-2xs font-semibold'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <History className="w-4 h-4" />
              <span>Reading History ({loanHistory.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reservations')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'reservations'
                  ? 'bg-blue-50 text-blue-700 shadow-2xs font-semibold'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span>
                Reservations ({reservations.filter((r) => ['waiting', 'notified'].includes(r.status)).length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/catalogue')}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>Browse Catalogue</span>
            </button>
          </aside>

          {/* Right Column: Main Content */}
          <main className="md:col-span-9 space-y-6">
            {/* Metric Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                    Active Loans
                  </p>
                  <p className="text-2xl font-extrabold text-blue-700 font-mono mt-0.5">
                    {activeLoans.length}
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5">Max cap: 3 titles</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5 stroke-[2]" />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                    Past Returns
                  </p>
                  <p className="text-2xl font-extrabold text-emerald-700 font-mono mt-0.5">
                    {loanHistory.length}
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5">Completed borrowings</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <History className="w-5 h-5 stroke-[2]" />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                    Outstanding Dues
                  </p>
                  <p
                    className={`text-2xl font-extrabold font-mono mt-0.5 ${
                      totalUnpaidFine > 0 ? 'text-rose-700' : 'text-gray-900'
                    }`}
                  >
                    ₹{totalUnpaidFine}
                  </p>
                  <p
                    className={`text-[11px] font-medium mt-0.5 ${
                      totalUnpaidFine > 0 ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    {totalUnpaidFine > 0
                      ? `${overdueCount} overdue loan(s) pending`
                      : 'Account in good standing'}
                  </p>
                </div>
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    totalUnpaidFine > 0
                      ? 'bg-rose-50 text-rose-600'
                      : 'bg-emerald-50 text-emerald-600'
                  }`}
                >
                  {totalUnpaidFine > 0 ? (
                    <AlertCircle className="w-5 h-5 stroke-[2]" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 stroke-[2]" />
                  )}
                </div>
              </div>
            </div>

            {/* Currently Borrowed Table / List */}
            {activeTab === 'active' && (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-gray-900">Currently Borrowed</h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {activeLoans.length} active physical loan item(s) checked out
                    </p>
                  </div>
                  <Link
                    to="/catalogue"
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 group transition-colors"
                  >
                    <span>Browse More</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>

                {isLoading ? (
                  <div className="p-8 text-center text-xs text-gray-400">
                    <RefreshCw className="w-4 h-4 animate-spin mx-auto mb-1" />
                    Loading your current loans...
                  </div>
                ) : activeLoans.length === 0 ? (
                  <div className="p-12 text-center space-y-3">
                    <BookOpen className="w-8 h-8 text-gray-300 mx-auto" />
                    <p className="text-sm font-semibold text-gray-700">No active book loans</p>
                    <p className="text-xs text-gray-400 max-w-sm mx-auto">
                      You currently have no books checked out from the library.
                    </p>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate('/catalogue')}
                      className="mt-2 text-xs"
                    >
                      Explore Library Collection
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {activeLoans.map((item) => {
                      const isOverdue = new Date() > new Date(item.dueAt);
                      const accruedFine =
                        item.accruedFine ||
                        (isOverdue
                          ? Math.max(1, Math.floor((new Date() - new Date(item.dueAt)) / 86400000)) * 5
                          : 0);

                      return (
                        <div
                          key={item._id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50/70 transition-colors"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <img
                              src={getBookCoverAsset({ title: item.bookId?.title })}
                              alt=""
                              className="w-10 h-14 rounded object-cover shadow-2xs shrink-0 border border-gray-200"
                            />
                            <div className="min-w-0">
                              <h3 className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                                {item.bookId?.title || 'Unknown Title'}
                              </h3>
                              <p className="text-[11px] text-gray-500 truncate">
                                {item.bookId?.author} &bull; Shelf: {item.bookId?.shelfLocation || 'CS-01'}
                              </p>
                              <p className="text-[10px] text-gray-400 font-mono mt-0.5">
                                Issued: {formatDate(item.issuedAt)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 text-xs shrink-0">
                            <div className="text-right">
                              <p className="text-[11px] text-gray-500">
                                Due: <span className={`font-semibold ${isOverdue ? 'text-rose-700' : 'text-gray-900'}`}>{formatDate(item.dueAt)}</span>
                              </p>
                              {item.renewCount > 0 && (
                                <p className="text-[10px] text-gray-400">
                                  Renewed: {item.renewCount} of 2 times
                                </p>
                              )}
                              {accruedFine > 0 && (
                                <p className="text-[11px] text-rose-700 font-mono font-bold">
                                  Late Fee: ₹{accruedFine}
                                </p>
                              )}
                            </div>

                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                                isOverdue
                                  ? 'bg-rose-50 text-rose-700 border-rose-200 font-bold'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {isOverdue ? 'Overdue' : 'On Time'}
                            </span>

                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={renewingId === item._id || item.renewCount >= 2}
                              onClick={() => handleRenew(item._id, item.bookId?.title)}
                              className="text-xs py-1.5 px-3"
                            >
                              {renewingId === item._id ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              ) : item.renewCount >= 2 ? (
                                'Max Renewals'
                              ) : (
                                'Renew (14d)'
                              )}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Reading History Table */}
            {activeTab === 'history' && (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-gray-100">
                  <h2 className="text-sm sm:text-base font-bold text-gray-900">Reading History</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Records of your previously returned books
                  </p>
                </div>

                {loanHistory.length === 0 ? (
                  <div className="p-12 text-center text-xs text-gray-400">
                    No past borrowing history recorded yet.
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {loanHistory.map((item) => (
                      <div
                        key={item._id}
                        className="p-4 flex items-center justify-between gap-3 hover:bg-gray-50/70 transition-colors"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <img
                            src={getBookCoverAsset({ title: item.bookId?.title })}
                            alt=""
                            className="w-8 h-12 rounded object-cover shadow-2xs shrink-0 border border-gray-200"
                          />
                          <div className="min-w-0">
                            <h3 className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                              {item.bookId?.title || 'Unknown Title'}
                            </h3>
                            <p className="text-[11px] text-gray-500 truncate">
                              {item.bookId?.author}
                            </p>
                          </div>
                        </div>

                        <div className="text-right text-xs shrink-0">
                          <p className="text-gray-500 text-[11px]">
                            Returned on <span className="font-semibold text-gray-800">{formatDate(item.returnedAt)}</span>
                          </p>
                          {item.fineAmount > 0 ? (
                            <span
                              className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                item.finePaid
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200 font-bold'
                              }`}
                            >
                              Late Fee ₹{item.fineAmount} {item.finePaid ? '(Settled)' : '(Pending)'}
                            </span>
                          ) : (
                            <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-600">
                              Returned on Time
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Reservations Queue Tab */}
            {activeTab === 'reservations' && (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-gray-900">
                      Title Reservations &amp; Holds
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Automated FIFO waitlist tracking for titles currently checked out by other members.
                    </p>
                  </div>
                  <Link
                    to="/catalogue"
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 group transition-colors"
                  >
                    <span>Browse Catalogue</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>

                {isLoading ? (
                  <div className="p-8 text-center text-xs text-gray-400">
                    <RefreshCw className="w-4 h-4 animate-spin mx-auto mb-1" />
                    Loading your reservations...
                  </div>
                ) : reservations.length === 0 ? (
                  <div className="p-12 text-center space-y-3">
                    <Bookmark className="w-8 h-8 text-gray-300 mx-auto" />
                    <p className="text-sm font-semibold text-gray-700">No active title reservations</p>
                    <p className="text-xs text-gray-400 max-w-sm mx-auto">
                      When a book has zero available copies, you can reserve it from the book details page to join the waitlist queue.
                    </p>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate('/catalogue')}
                      className="mt-2 text-xs"
                    >
                      Browse Catalogue
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {reservations.map((item) => {
                      const isActiveHold = item.status === 'notified';
                      const isWaiting = item.status === 'waiting';
                      const isFulfilled = item.status === 'fulfilled';
                      const isCancelled = item.status === 'cancelled';

                      return (
                        <div
                          key={item._id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50/70 transition-colors"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <img
                              src={getBookCoverAsset({ title: item.bookId?.title })}
                              alt=""
                              className="w-10 h-14 rounded object-cover shadow-2xs shrink-0 border border-gray-200"
                            />
                            <div className="min-w-0">
                              <h3 className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                                {item.bookId?.title || 'Unknown Title'}
                              </h3>
                              <p className="text-[11px] text-gray-500 truncate">
                                {item.bookId?.author} &bull; Shelf: {item.bookId?.shelfLocation || 'CS-01'}
                              </p>
                              <p className="text-[10px] text-gray-400 font-mono mt-0.5">
                                Reserved: {formatDate(item.createdAt)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 text-xs shrink-0">
                            <div className="text-right">
                              {isActiveHold ? (
                                <div>
                                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                    Ready for Pickup
                                  </span>
                                  {item.expiresAt && (
                                    <p className="text-[10px] text-emerald-700 font-medium mt-0.5">
                                      Hold expires: {formatDate(item.expiresAt)}
                                    </p>
                                  )}
                                </div>
                              ) : isWaiting ? (
                                <div>
                                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 font-mono">
                                    Queue Position #{item.position}
                                  </span>
                                  <p className="text-[10px] text-gray-400 mt-0.5">
                                    Waiting for return
                                  </p>
                                </div>
                              ) : isFulfilled ? (
                                <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                                  Checked Out
                                </span>
                              ) : (
                                <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-600 border border-gray-200">
                                  Cancelled
                                </span>
                              )}
                            </div>

                            {(isWaiting || isActiveHold) && (
                              <button
                                type="button"
                                disabled={cancellingId === item._id}
                                onClick={() =>
                                  handleCancelReservation(item._id, item.bookId?.title)
                                }
                                className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 transition-colors disabled:opacity-50 cursor-pointer"
                              >
                                {cancellingId === item._id ? 'Cancelling...' : 'Cancel Hold'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </main>
        </div>

        {/* Personalized Recommendations Engine (Stretch Goal 2) */}
        {recommendations.length > 0 && (
          <div className="pt-6 border-t border-gray-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                  <h2 className="text-base sm:text-lg font-bold text-gray-900">
                    Recommended For You
                  </h2>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  {preferredCategories.length > 0
                    ? `Curated based on your borrowing activity in ${preferredCategories.join(', ')}`
                    : 'Curated institutional library selections tailored for you'}
                </p>
              </div>
              <Link
                to="/catalogue"
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 flex items-center gap-1 group"
              >
                <span>Explore Full Catalogue</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {recommendations.map((b) => (
                <Link
                  key={b._id}
                  to={`/books/${b._id}`}
                  className="bg-white border border-gray-200 hover:border-blue-300 rounded-2xl p-3.5 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    <div className="aspect-3/4 rounded-xl overflow-hidden bg-gray-100 relative">
                      <img
                        src={getBookCoverAsset(b)}
                        alt={b.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/95 text-gray-800 shadow-2xs border border-gray-150">
                        {b.category}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-gray-900 line-clamp-1 group-hover:text-blue-700 transition-colors">
                        {b.title}
                      </h3>
                      <p className="text-[11px] text-gray-500 line-clamp-1">{b.author}</p>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-[11px]">
                    <span className="font-mono text-emerald-700 font-semibold">
                      {b.availableCopies} available
                    </span>
                    <span className="font-semibold text-blue-600 group-hover:underline">
                      View
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
