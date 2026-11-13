import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { reportService } from '../services/reportService';
import { getBookCoverAsset } from '../utils/covers';
import { formatDate } from '../utils/formatters';
import {
  BarChart3,
  TrendingUp,
  AlertTriangle,
  BookOpen,
  Layers,
  CheckCircle2,
  Clock,
  Banknote,
  RefreshCw,
  ArrowLeft,
  Users,
  Tag,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../components/common/Button';

export const ReportsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [metrics, setMetrics] = useState({
    totalCirculationRecords: 0,
    status: { active: 0, returned: 0, overdue: 0 },
    fines: {
      totalFinesAccrued: 0,
      totalFinesCollected: 0,
      totalFinesPending: 0,
      settledTransactionsCount: 0,
    },
    categories: [],
    activeWaitlistCount: 0,
  });

  const [popularBooks, setPopularBooks] = useState([]);
  const [overdueReport, setOverdueReport] = useState({
    totalOverdue: 0,
    totalPotentialFines: 0,
    bands: {
      minor_1_to_3_days: 0,
      moderate_4_to_7_days: 0,
      severe_8_plus_days: 0,
    },
    records: [],
  });

  const loadAllAnalytics = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [metricsRes, popularRes, overdueRes] = await Promise.all([
        reportService.getCirculationMetrics(),
        reportService.getPopularBooks({ limit: 10 }),
        reportService.getOverdueReport(),
      ]);

      if (metricsRes.success) setMetrics(metricsRes.data);
      if (popularRes.success) setPopularBooks(popularRes.data);
      if (overdueRes.success) setOverdueReport(overdueRes.data);
    } catch (err) {
      console.error('Failed to load institutional analytics:', err);
      setError(err.message || 'Failed to fetch analytics reporting data.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllAnalytics();
  }, [loadAllAnalytics]);

  // Derived financial collection recovery rate
  const totalAccrued = metrics.fines.totalFinesAccrued || 0;
  const totalCollected = metrics.fines.totalFinesCollected || 0;
  const collectionRecoveryRate =
    totalAccrued > 0 ? Math.round((totalCollected / totalAccrued) * 100) : 100;

  // Maximum checkout count for scaling relative bars
  const maxCheckouts = popularBooks.length > 0 ? Math.max(...popularBooks.map((b) => b.totalLoans)) : 1;
  const maxCategoryLoans =
    metrics.categories.length > 0 ? Math.max(...metrics.categories.map((c) => c.loanCount)) : 1;

  return (
    <div className="w-full bg-slate-50 min-h-screen pb-20 text-slate-900">
      {/* Institutional Reports Header */}
      <section className="bg-white border-b border-slate-200 py-6 sm:py-8 mb-8 select-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <Link
                to={user?.role === 'admin' ? '/admin/dashboard' : '/librarian/dashboard'}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-blue-700 mb-2 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Dashboard</span>
              </Link>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900">
                Institutional Analytics &amp; Reports
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Real-time MongoDB aggregation telemetry across circulation desk transactions, inventory turnover, and financial collections.
              </p>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={loadAllAnalytics}
              disabled={isLoading}
              className="self-start sm:self-auto gap-1.5 text-xs rounded-xl"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh Metrics</span>
            </Button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-between text-xs text-rose-800">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={loadAllAnalytics}
              className="text-xs font-semibold text-rose-700 underline cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* 1. Executive Summary Metric Tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                Active Loans
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-blue-700 font-mono mt-1">
                {metrics.status.active || 0}
              </p>
              <p className="text-[11px] text-gray-500 mt-0.5">Physical items on loan</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <BookOpen className="w-6 h-6 stroke-[2]" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                Total Returns
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700 font-mono mt-1">
                {metrics.status.returned || 0}
              </p>
              <p className="text-[11px] text-gray-500 mt-0.5">Completed borrowings</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6 stroke-[2]" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                Overdue Loans
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-rose-700 font-mono mt-1">
                {overdueReport.totalOverdue || 0}
              </p>
              <p className="text-[11px] text-rose-600 mt-0.5 font-medium">
                ₹{overdueReport.totalPotentialFines} late fines accrued
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6 stroke-[2]" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                Fine Recovery Rate
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-mono mt-1">
                {collectionRecoveryRate}%
              </p>
              <p className="text-[11px] text-gray-500 mt-0.5">
                ₹{totalCollected} of ₹{totalAccrued} settled
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-gray-100 text-gray-700 flex items-center justify-center shrink-0">
              <Banknote className="w-6 h-6 stroke-[2]" />
            </div>
          </div>
        </div>

        {/* 2. Top Borrowed Titles & Category Breakdown Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Top 10 Most Borrowed Books */}
          <div className="lg:col-span-7 bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                <TrendingUp className="w-4 h-4 text-blue-600" />
                <span>Collection Popularity</span>
              </div>
              <h2 className="text-base font-bold text-gray-900">
                Top 10 Most Borrowed Titles
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Aggregated by cumulative historical checkouts and active loans.
              </p>
            </div>

            {popularBooks.length === 0 ? (
              <div className="py-12 text-center text-xs text-gray-400">
                No borrowing activity recorded in the collection yet.
              </div>
            ) : (
              <div className="space-y-3.5">
                {popularBooks.map((item, idx) => {
                  const percentage = Math.round((item.totalLoans / maxCheckouts) * 100);

                  return (
                    <div
                      key={item._id}
                      className="p-3 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-5 font-mono font-bold text-gray-400 shrink-0 text-center">
                            #{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <Link
                              to={`/books/${item._id}`}
                              className="font-bold text-gray-900 hover:text-blue-700 truncate block"
                            >
                              {item.title}
                            </Link>
                            <p className="text-[11px] text-gray-500 truncate">
                              {item.author} &bull; <span className="font-mono">{item.category}</span>
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="font-mono font-bold text-blue-700 text-sm">
                            {item.totalLoans}
                          </span>
                          <span className="text-[10px] text-gray-400 ml-1">loans</span>
                        </div>
                      </div>

                      {/* Visual Bar Proportional Indicator */}
                      <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-blue-600 h-full rounded-full transition-all duration-500"
                          style={{ width: `${Math.max(6, percentage)}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-gray-400 font-mono pt-0.5">
                        <span>{item.activeLoans} currently on loan</span>
                        <span>
                          {item.availableCopies} of {item.totalCopies} copies on shelf
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Circulation by Discipline / Category */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                  <Tag className="w-4 h-4 text-emerald-600" />
                  <span>Academic Engagement</span>
                </div>
                <h2 className="text-base font-bold text-gray-900">
                  Circulation by Discipline
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Proportional borrowing breakdown across book categories.
                </p>
              </div>

              {metrics.categories.length === 0 ? (
                <div className="py-8 text-center text-xs text-gray-400">
                  No categorized checkouts recorded yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {metrics.categories.map((cat) => {
                    const percentage = Math.round((cat.loanCount / maxCategoryLoans) * 100);

                    return (
                      <div key={cat._id} className="space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-gray-800">{cat._id}</span>
                          <span className="font-mono text-gray-500">
                            {cat.loanCount} checkout{cat.loanCount === 1 ? '' : 's'}
                          </span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.max(5, percentage)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Overdue Aging Risk Bands */}
            <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
              <div>
                <h3 className="text-sm font-bold text-gray-900">Overdue Aging Bands</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Stratification of overdue loans by recovery delay.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <p className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">
                    1-3 Days
                  </p>
                  <p className="text-lg font-extrabold text-amber-900 font-mono mt-1">
                    {overdueReport.bands.minor_1_to_3_days}
                  </p>
                  <p className="text-[10px] text-amber-700">Minor delay</p>
                </div>

                <div className="p-3 rounded-xl bg-orange-50 border border-orange-200">
                  <p className="text-[10px] font-bold text-orange-800 uppercase tracking-wider">
                    4-7 Days
                  </p>
                  <p className="text-lg font-extrabold text-orange-900 font-mono mt-1">
                    {overdueReport.bands.moderate_4_to_7_days}
                  </p>
                  <p className="text-[10px] text-orange-700">Moderate delay</p>
                </div>

                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                  <p className="text-[10px] font-bold text-rose-800 uppercase tracking-wider">
                    8+ Days
                  </p>
                  <p className="text-lg font-extrabold text-rose-900 font-mono mt-1">
                    {overdueReport.bands.severe_8_plus_days}
                  </p>
                  <p className="text-[10px] text-rose-700">Severe delay</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Detailed Overdue Risk Exposure Table */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-5 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-gray-900">
                Active Overdue Borrowing Accounts
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Itemized delinquent loans requiring member reminder or administrative hold.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
              Total Delinquency: ₹{overdueReport.totalPotentialFines}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8F5] border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Title &amp; Shelf Location</th>
                  <th className="py-3 px-4">Borrower Details</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Days Overdue</th>
                  <th className="py-3 px-4">Accrued Penalty</th>
                  <th className="py-3 px-4 text-right">Circulation Desk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {overdueReport.records.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-gray-500">
                      Zero delinquent loans! All active borrowings are within their due periods.
                    </td>
                  </tr>
                ) : (
                  overdueReport.records.map((rec) => (
                    <tr key={rec._id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-bold text-gray-900">{rec.book.title}</p>
                        <p className="text-[11px] text-gray-500 font-mono">
                          Shelf: {rec.book.shelfLocation || 'CS-01'} &bull; ISBN: {rec.book.isbn}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-gray-900">{rec.borrower.name}</p>
                        <p className="text-[11px] text-gray-500 font-mono">
                          {rec.borrower.memberId} &bull; {rec.borrower.email}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-gray-700">
                        {formatDate(rec.dueAt)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 font-mono">
                          {rec.daysOverdue} days late
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-rose-700 text-sm">
                        ₹{rec.accruedFine}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          to="/circulation"
                          className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                        >
                          Open Desk &rarr;
                        </Link>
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
