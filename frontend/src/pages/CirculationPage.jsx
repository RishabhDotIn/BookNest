import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { issueService } from '../services/issueService';
import { reservationService } from '../services/reservationService';
import { bookService } from '../services/bookService';
import { authService } from '../services/authService';
import { useDebounce } from '../hooks/useDebounce';
import { formatDate } from '../utils/formatters';
import { getBookCoverAsset } from '../utils/covers';
import {
  Layers,
  Search,
  BookOpen,
  User as UserIcon,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Clock,
  Calendar,
  ArrowRight,
  ShieldCheck,
  Check,
  AlertTriangle,
  Receipt,
  X,
  CreditCard,
  Banknote,
  Smartphone,
  Bookmark,
  Printer,
  ScanLine,
  QrCode,
  Camera,
  Keyboard,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { CameraBarcodeScanner } from '../components/common/CameraBarcodeScanner';

export const CirculationPage = () => {
  const { user } = useAuth();
  const { addToast } = useToast();

  // 1. Member Lookup State
  const [memberSearch, setMemberSearch] = useState('');
  const debouncedMemberSearch = useDebounce(memberSearch, 250);
  const [memberResults, setMemberResults] = useState([]);
  const [selectedMember, setSelectedMember] = useState(null);
  const [memberLoans, setMemberLoans] = useState([]);
  const [isMemberSearching, setIsMemberSearching] = useState(false);

  // 2. Book Lookup State
  const [bookSearch, setBookSearch] = useState('');
  const debouncedBookSearch = useDebounce(bookSearch, 250);
  const [bookResults, setBookResults] = useState([]);
  const [selectedBook, setSelectedBook] = useState(null);
  const [isBookSearching, setIsBookSearching] = useState(false);
  const [loanPeriodDays, setLoanPeriodDays] = useState(14);

  // 3. Circulation Table & Stats State
  const [issues, setIssues] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [isIssuesLoading, setIsIssuesLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [circulationStats, setCirculationStats] = useState({
    activeLoans: 0,
    returnedLoans: 0,
    overdueLoans: 0,
    totalUnpaidFines: 0,
  });

  // 4. Fine Settlement Modal State (Zero Native Popups)
  const [settlingRecord, setSettlingRecord] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [isSettling, setIsSettling] = useState(false);
  const [settlementReceipt, setSettlementReceipt] = useState(null);

  // 5. Inline Notification State
  const [actionAlert, setActionAlert] = useState(null);

  // 6. Barcode / Quick Scanner Modal State
  const [isBarcodeModalOpen, setIsBarcodeModalOpen] = useState(false);
  const [scannerMode, setScannerMode] = useState('camera'); // 'camera' | 'manual'
  const [scannedInput, setScannedInput] = useState('');
  const [isProcessingScan, setIsProcessingScan] = useState(false);
  const [scanFeedback, setScanFeedback] = useState(null);
  const [scannedBooks, setScannedBooks] = useState([]);
  const [modalMemberSearch, setModalMemberSearch] = useState('');
  const [modalMemberResults, setModalMemberResults] = useState([]);

  // Auto-search members inside scanner modal
  useEffect(() => {
    if (!modalMemberSearch.trim()) {
      setModalMemberResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await authService.getUsers({ search: modalMemberSearch.trim(), limit: 4 });
        if (res.success && res.data?.users) {
          setModalMemberResults(res.data.users);
        }
      } catch (_) {}
    }, 200);
    return () => clearTimeout(timer);
  }, [modalMemberSearch]);

  // Load General Circulation Feed & Stats
  const loadCirculationFeed = useCallback(async () => {
    setIsIssuesLoading(true);
    try {
      if (statusFilter === 'overdue_fines') {
        const [overdueRes, statsRes] = await Promise.all([
          issueService.getOverdueIssues(),
          issueService.getCirculationStats(),
        ]);
        if (overdueRes.success && overdueRes.data?.records) {
          setIssues(
            overdueRes.data.records.map((r) => ({
              ...r,
              bookId: r.book,
              userId: r.member,
            }))
          );
        }
        if (statsRes.success && statsRes.data) {
          setCirculationStats(statsRes.data);
        }
      } else if (statusFilter === 'reservations') {
        const [resList, statsRes] = await Promise.all([
          reservationService.getAllReservations(),
          issueService.getCirculationStats(),
        ]);
        if (resList.success && Array.isArray(resList.data)) {
          setIssues(resList.data);
        }
        if (statsRes.success && statsRes.data) {
          setCirculationStats(statsRes.data);
        }
      } else {
        const [issuesRes, statsRes] = await Promise.all([
          issueService.getIssues({ status: statusFilter, limit: 30 }),
          issueService.getCirculationStats(),
        ]);

        if (issuesRes.success && issuesRes.data?.issues) {
          setIssues(issuesRes.data.issues);
        }
        if (statsRes.success && statsRes.data) {
          setCirculationStats(statsRes.data);
        }
      }
    } catch (err) {
      console.error('Failed to load circulation records:', err);
    } finally {
      setIsIssuesLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadCirculationFeed();
  }, [loadCirculationFeed]);

  // Handle Debounced Member Search
  useEffect(() => {
    if (!debouncedMemberSearch || debouncedMemberSearch.trim().length < 2) {
      setMemberResults([]);
      setIsMemberSearching(false);
      return;
    }

    const searchMembers = async () => {
      setIsMemberSearching(true);
      try {
        const res = await authService.getUsers({
          search: debouncedMemberSearch.trim(),
          limit: 6,
        });
        if (res.success && res.data?.users) {
          setMemberResults(res.data.users);
        }
      } catch (err) {
        console.error('Member lookup failed:', err);
      } finally {
        setIsMemberSearching(false);
      }
    };

    searchMembers();
  }, [debouncedMemberSearch]);

  // Handle Debounced Book Search
  useEffect(() => {
    if (!debouncedBookSearch || debouncedBookSearch.trim().length < 2) {
      setBookResults([]);
      setIsBookSearching(false);
      return;
    }

    const searchBooks = async () => {
      setIsBookSearching(true);
      try {
        const res = await bookService.getBooks({
          search: debouncedBookSearch.trim(),
          limit: 6,
        });
        if (res.success && res.data?.books) {
          setBookResults(res.data.books);
        }
      } catch (err) {
        console.error('Book lookup failed:', err);
      } finally {
        setIsBookSearching(false);
      }
    };

    searchBooks();
  }, [debouncedBookSearch]);

  // When Member is selected, load their active loans
  const handleSelectMember = async (targetUser) => {
    setSelectedMember(targetUser);
    setMemberResults([]);
    setMemberSearch(targetUser.name);
    setActionAlert(null);

    try {
      const res = await issueService.getIssues({ userId: targetUser._id });
      if (res.success && res.data?.issues) {
        setMemberLoans(res.data.issues);
      }
    } catch (err) {
      console.error('Failed to load member loans:', err);
    }
  };

  // Select Book
  const handleSelectBook = (targetBook) => {
    setSelectedBook(targetBook);
    setBookResults([]);
    setBookSearch(targetBook.title);
    setActionAlert(null);
  };

  // Active checkouts for currently selected member
  const activeMemberLoans = memberLoans.filter((l) => l.status !== 'returned');
  const isMemberCapReached = activeMemberLoans.length >= 3;

  // Check if selected book is already loaned to selected member
  const isBookAlreadyLoaned =
    selectedBook &&
    selectedMember &&
    activeMemberLoans.some(
      (l) => l.bookId?._id === selectedBook._id || l.bookId === selectedBook._id
    );

  // Execute Issue Book Transaction
  const handleIssueBook = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!selectedMember || !selectedBook) {
      setActionAlert({
        type: 'error',
        message: 'Please select both an active member and an available book.',
      });
      return;
    }

    if (isBookAlreadyLoaned) {
      setActionAlert({
        type: 'error',
        message: `Member ${selectedMember.name} already has an active loan for "${selectedBook.title}".`,
      });
      return;
    }

    if (isMemberCapReached) {
      setActionAlert({
        type: 'error',
        message: `Member ${selectedMember.name} has reached the maximum borrowing limit (3 active books).`,
      });
      return;
    }

    setIsSubmitting(true);
    setActionAlert(null);

    try {
      const res = await issueService.issueBook({
        bookId: selectedBook._id,
        userId: selectedMember._id,
        dueDays: Number(loanPeriodDays),
      });

      if (res.success) {
        setActionAlert({
          type: 'success',
          message: `Success: "${selectedBook.title}" issued to ${selectedMember.name}. Due on ${formatDate(res.data.dueAt)}.`,
        });
        addToast({
          type: 'success',
          message: `Issued "${selectedBook.title}" successfully.`,
        });

        setSelectedBook(null);
        setBookSearch('');
        const updatedLoans = await issueService.getIssues({ userId: selectedMember._id });
        if (updatedLoans.success) setMemberLoans(updatedLoans.data.issues);
        loadCirculationFeed();
      }
    } catch (err) {
      const errorMsg =
        err.message ||
        err.response?.data?.error?.message ||
        'Failed to complete book checkout.';
      setActionAlert({
        type: 'error',
        message: errorMsg,
      });
      addToast({
        type: 'error',
        message: errorMsg,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Batch Issue Multiple Stacked Books
  const handleBatchIssue = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!selectedMember || scannedBooks.length === 0) {
      setActionAlert({
        type: 'error',
        message: 'Please select an active member and at least one book in the lending stack.',
      });
      return;
    }

    setIsSubmitting(true);
    setActionAlert(null);

    const successfulTitles = [];
    const failedItems = [];

    for (const b of scannedBooks) {
      try {
        const res = await issueService.issueBook({
          bookId: b._id,
          userId: selectedMember._id,
          dueDays: Number(loanPeriodDays),
        });

        if (res.success) {
          successfulTitles.push(b.title);
        } else {
          failedItems.push(`${b.title} (${res.error?.message || 'Error'})`);
        }
      } catch (err) {
        const errMsg = err.response?.data?.error?.message || err.message || 'Issue failed';
        failedItems.push(`${b.title} (${errMsg})`);
      }
    }

    if (successfulTitles.length > 0) {
      const msg = `Success: Lent ${successfulTitles.length} book(s) to ${selectedMember.name}: ${successfulTitles.join(', ')}.`;
      setActionAlert({ type: 'success', message: msg });
      addToast({ type: 'success', message: msg });

      setScannedBooks((prev) => prev.filter((b) => !successfulTitles.includes(b.title)));
      setSelectedBook(null);
      setBookSearch('');
      const updatedLoans = await issueService.getIssues({ userId: selectedMember._id });
      if (updatedLoans.success) setMemberLoans(updatedLoans.data.issues);
      loadCirculationFeed();
      setIsBarcodeModalOpen(false);
    }

    if (failedItems.length > 0) {
      const errMsg = `Could not issue: ${failedItems.join('; ')}`;
      setActionAlert({ type: 'error', message: errMsg });
      addToast({ type: 'error', message: errMsg });
    }

    setIsSubmitting(false);
  };

  // Process Return Action
  const handleReturnBook = async (issueId, bookTitle) => {
    try {
      const res = await issueService.returnBook(issueId);
      if (res.success) {
        const msg = res.data?.fineAmount > 0
          ? `Returned "${bookTitle}". Late fee assessed: ₹${res.data.fineAmount}.`
          : `Returned "${bookTitle}" successfully on time.`;

        setActionAlert({
          type: 'success',
          message: msg,
        });
        addToast({
          type: 'success',
          message: msg,
        });

        if (selectedMember) {
          const updatedLoans = await issueService.getIssues({ userId: selectedMember._id });
          if (updatedLoans.success) setMemberLoans(updatedLoans.data.issues);
        }
        loadCirculationFeed();
      }
    } catch (err) {
      const errorMsg =
        err.message ||
        err.response?.data?.error?.message ||
        'Failed to process book return.';
      setActionAlert({
        type: 'error',
        message: errorMsg,
      });
      addToast({
        type: 'error',
        message: errorMsg,
      });
    }
  };

  // Process Renew Action
  const handleRenewBook = async (issueId, bookTitle) => {
    try {
      const res = await issueService.renewBook(issueId);
      if (res.success) {
        const msg = `Renewed "${bookTitle}" until ${formatDate(res.data.dueAt)}.`;
        setActionAlert({
          type: 'success',
          message: msg,
        });
        addToast({
          type: 'success',
          message: msg,
        });

        if (selectedMember) {
          const updatedLoans = await issueService.getIssues({ userId: selectedMember._id });
          if (updatedLoans.success) setMemberLoans(updatedLoans.data.issues);
        }
        loadCirculationFeed();
      }
    } catch (err) {
      const errorMsg =
        err.message ||
        err.response?.data?.error?.message ||
        'Failed to renew book loan.';
      setActionAlert({
        type: 'error',
        message: errorMsg,
      });
      addToast({
        type: 'error',
        message: errorMsg,
      });
    }
  };

  // Cancel Reservation Action (Staff)
  const handleCancelReservationStaff = async (reservationId, bookTitle) => {
    try {
      const res = await reservationService.cancelReservation(reservationId);
      if (res.success) {
        addToast({
          type: 'info',
          message: `Reservation for "${bookTitle}" cancelled. Queue positions re-indexed.`,
        });
        loadCirculationFeed();
      }
    } catch (err) {
      const errorMsg =
        err.message ||
        err.response?.data?.error?.message ||
        'Failed to cancel reservation.';
      addToast({
        type: 'error',
        message: errorMsg,
      });
    }
  };

  // Open Settlement Modal
  const openSettlementModal = (record) => {
    const rawFine = record.fineAmount || record.accruedFine || 0;
    const isActivelyOverdue =
      record.status !== 'returned' && new Date() > new Date(record.dueAt);
    const computedFine =
      rawFine > 0
        ? rawFine
        : isActivelyOverdue
        ? Math.max(1, Math.floor((new Date() - new Date(record.dueAt)) / 86400000)) * 5
        : 0;

    setSettlingRecord({
      ...record,
      calculatedFine: computedFine,
    });
    setPaymentMethod('cash');
    setSettlementReceipt(null);
  };

  // Execute Fine Settlement
  const handleSettleFine = async () => {
    if (!settlingRecord) return;
    setIsSettling(true);

    try {
      const res = await issueService.payFine(settlingRecord._id, {
        paymentMethod,
      });

      if (res.success && res.data?.receipt) {
        setSettlementReceipt(res.data.receipt);
        addToast({
          type: 'success',
          message: `Fine of ₹${res.data.receipt.amountPaid} settled successfully.`,
        });
        loadCirculationFeed();
      }
    } catch (err) {
      const msg = err.message || 'Failed to settle fine.';
      addToast({
        type: 'error',
        message: msg,
      });
    } finally {
      setIsSettling(false);
    }
  };

  // Generate and Print Official Library Receipt
  const handlePrintReceipt = () => {
    if (!settlementReceipt) return;
    const printWindow = window.open('', '_blank', 'width=650,height=750');
    if (!printWindow) {
      addToast({
        type: 'error',
        message: 'Unable to open print preview. Please check browser popup settings.',
      });
      return;
    }
    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <title>Receipt ${settlementReceipt.receiptId} - BookNest Library</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
            margin: 36px;
            color: #111827;
            background: #ffffff;
          }
          .receipt-box {
            border: 2px solid #e5e7eb;
            border-radius: 12px;
            padding: 28px;
            max-width: 520px;
            margin: 0 auto;
          }
          .header {
            text-align: center;
            border-bottom: 2px dashed #cbd5e1;
            padding-bottom: 16px;
            margin-bottom: 20px;
          }
          .header h1 {
            font-size: 18px;
            font-weight: 800;
            margin: 0 0 4px;
            color: #1d4ed8;
            letter-spacing: 0.05em;
            text-transform: uppercase;
          }
          .header p {
            font-size: 12px;
            color: #4b5563;
            margin: 0;
          }
          .badge {
            display: inline-block;
            margin-top: 10px;
            padding: 3px 10px;
            background: #dcfce7;
            color: #15803d;
            font-weight: 700;
            font-size: 11px;
            border-radius: 9999px;
            border: 1px solid #86efac;
            text-transform: uppercase;
          }
          .row {
            display: flex;
            justify-content: space-between;
            font-size: 12px;
            margin-bottom: 10px;
          }
          .label {
            color: #6b7280;
            font-weight: 500;
          }
          .val {
            font-weight: 600;
            color: #111827;
          }
          .amount-row {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 12px 16px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin: 16px 0;
          }
          .amount-val {
            font-size: 20px;
            font-weight: 800;
            color: #15803d;
            font-family: monospace;
          }
          .stamp {
            border: 2px solid #15803d;
            color: #15803d;
            font-weight: 800;
            font-size: 12px;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            padding: 6px 12px;
            display: inline-block;
            transform: rotate(-2deg);
            margin: 12px 0;
          }
          .sig-row {
            margin-top: 32px;
            display: flex;
            justify-content: space-between;
            font-size: 11px;
            color: #4b5563;
          }
          .sig-line {
            border-top: 1px solid #9ca3af;
            padding-top: 4px;
            width: 160px;
            text-align: center;
          }
          .footer {
            border-top: 1px solid #e5e7eb;
            margin-top: 20px;
            padding-top: 12px;
            font-size: 10px;
            color: #9ca3af;
            text-align: center;
          }
          @media print {
            body { margin: 0; }
            .receipt-box { border: none; padding: 12px; }
          }
        </style>
      </head>
      <body>
        <div class="receipt-box">
          <div class="header">
            <h1>BookNest Institutional Library</h1>
            <p>Circulation & Overdue Settlement Desk</p>
            <div class="badge">Official Payment Receipt</div>
          </div>
          <div class="row">
            <span class="label">Receipt Reference</span>
            <span class="val" style="font-family: monospace;">${settlementReceipt.receiptId}</span>
          </div>
          <div class="row">
            <span class="label">Date & Time</span>
            <span class="val">${new Date(settlementReceipt.paidAt).toLocaleString()}</span>
          </div>
          <div class="row">
            <span class="label">Borrower Name</span>
            <span class="val">${settlementReceipt.member?.name || 'Library Member'}</span>
          </div>
          <div class="row">
            <span class="label">Member ID</span>
            <span class="val" style="font-family: monospace;">${settlementReceipt.member?.memberId || 'N/A'}</span>
          </div>
          <div class="row">
            <span class="label">Settlement Mode</span>
            <span class="val" style="text-transform: uppercase;">${settlementReceipt.paymentMethod}</span>
          </div>
          <div class="row">
            <span class="label">Staff / Cashier</span>
            <span class="val">${user?.name || 'Authorized Librarian'}</span>
          </div>

          <div class="amount-row">
            <span style="font-weight: 700; color: #334155; font-size: 13px;">Late Fine Paid in Full</span>
            <span class="amount-val">₹${settlementReceipt.amountPaid}</span>
          </div>

          <div style="text-align: center;">
            <div class="stamp">[ PAID - VERIFIED ]</div>
          </div>

          <div class="sig-row">
            <div class="sig-line">Member Signature</div>
            <div class="sig-line">Librarian Signature</div>
          </div>

          <div class="footer">
            Computer-generated institutional receipt valid under BookNest Library Regulations.
          </div>
        </div>
        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Handle Quick Barcode / Scanner Code Matching
  const handleBarcodeScan = async (code) => {
    const trimmed = (code || scannedInput).trim();
    if (!trimmed) return;
    setIsProcessingScan(true);
    setScanFeedback(null);

    try {
      // 1. If starts with BN- or contains @, check member ledger
      if (trimmed.toUpperCase().startsWith('BN-') || trimmed.includes('@')) {
        const res = await authService.getUsers({ search: trimmed, limit: 1 });
        if (res.success && res.data?.users?.length > 0) {
          const matchedMember = res.data.users[0];
          await handleSelectMember(matchedMember);
          setScanFeedback({
            type: 'success',
            message: `Member Verified: ${matchedMember.name} (${matchedMember.memberId})`,
          });
          setScannedInput('');
          return;
        }
      }

      // 2. Otherwise try catalogue book lookup (ISBN or title)
      const bookRes = await bookService.getBooks({ search: trimmed, limit: 1 });
      if (bookRes.success && bookRes.data?.books?.length > 0) {
        const matchedBook = bookRes.data.books[0];
        handleSelectBook(matchedBook);
        setScannedInput('');

        // Check if already in stack
        const alreadyInStack = scannedBooks.some((b) => b._id === matchedBook._id);
        if (alreadyInStack) {
          setScanFeedback({
            type: 'info',
            message: `"${matchedBook.title}" is already in the lending stack.`,
          });
          return;
        }

        // Check available copies
        if (matchedBook.availableCopies <= 0) {
          setScanFeedback({
            type: 'error',
            message: `"${matchedBook.title}" is out of stock (0 copies on shelf).`,
          });
          return;
        }

        // Check member borrowing quota limit (max 3 books)
        const currentLoanCount = activeMemberLoans ? activeMemberLoans.length : 0;
        const remainingSlots = Math.max(0, 3 - currentLoanCount);
        if (selectedMember && scannedBooks.length >= remainingSlots) {
          setScanFeedback({
            type: 'error',
            message: `Cannot add: ${selectedMember.name} has only ${remainingSlots} borrowing slot(s) left.`,
          });
          return;
        }

        // Stack book into queue
        setScannedBooks((prev) => {
          if (prev.some((b) => b._id === matchedBook._id)) return prev;
          return [...prev, matchedBook];
        });

        const updatedCount = scannedBooks.length + 1;
        setScanFeedback({
          type: 'success',
          message: `Stacked: "${matchedBook.title}" (${updatedCount} book${updatedCount > 1 ? 's' : ''} ready to lend)`,
        });
        return;
      }

      // 3. Fallback: try member search in case code is member name
      const fallbackMemberRes = await authService.getUsers({ search: trimmed, limit: 1 });
      if (fallbackMemberRes.success && fallbackMemberRes.data?.users?.length > 0) {
        const matchedMember = fallbackMemberRes.data.users[0];
        await handleSelectMember(matchedMember);
        setScanFeedback({
          type: 'success',
          message: `Member Verified: ${matchedMember.name} (${matchedMember.memberId})`,
        });
        setScannedInput('');
        return;
      }

      setScanFeedback({
        type: 'error',
        message: `No matching library member or catalogued item found for barcode "${trimmed}".`,
      });
    } catch (err) {
      setScanFeedback({
        type: 'error',
        message: 'Barcode lookup request failed.',
      });
    } finally {
      setIsProcessingScan(false);
    }
  };

  return (
    <div className="w-full bg-slate-50 min-h-screen pb-24 text-slate-900">
      {/* 1. Header Banner */}
      <section className="bg-white border-b border-slate-200 py-6 sm:py-8 mb-8 select-none">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-700" />
                  <span>Institutional Circulation Desk</span>
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Circulation &amp; Loan Ledger
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Manage physical checkouts, process book returns, collect overdue fines, and monitor borrowing quotas.
              </p>
            </div>

            {/* Quick Metrics Bar */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="bg-white border border-gray-200 rounded-xl px-3.5 py-2 shadow-2xs">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Active Loans</p>
                <p className="text-lg font-extrabold text-blue-700 font-mono mt-0.5">
                  {circulationStats.activeLoans}
                </p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl px-3.5 py-2 shadow-2xs">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Overdue</p>
                <p className="text-lg font-extrabold text-rose-700 font-mono mt-0.5">
                  {circulationStats.overdueLoans}
                </p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl px-3.5 py-2 shadow-2xs">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Unpaid Fines</p>
                <p className="text-lg font-extrabold text-amber-700 font-mono mt-0.5">
                  ₹{circulationStats.totalUnpaidFines || 0}
                </p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl px-3.5 py-2 shadow-2xs">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Returns</p>
                <p className="text-lg font-extrabold text-emerald-700 font-mono mt-0.5">
                  {circulationStats.returnedLoans}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Inline Operational Alert (Zero Browser Popups) */}
        {actionAlert && (
          <div
            className={`p-4 rounded-2xl border flex items-start gap-3 transition-all ${
              actionAlert.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {actionAlert.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 text-xs sm:text-sm font-medium leading-relaxed">
              {actionAlert.message}
            </div>
            <button
              type="button"
              onClick={() => setActionAlert(null)}
              className="text-gray-400 hover:text-gray-600 text-xs font-bold px-1"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Quick Action Tools Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-gray-200 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <ScanLine className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-gray-900">Book Barcode Scanner &amp; Desk</p>
              <p className="text-[11px] text-gray-500">Fast-track lending by scanning the book barcode from the rack or student card.</p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setIsBarcodeModalOpen(true);
              setScannerMode('camera');
              setScanFeedback(null);
              setScannedInput('');
            }}
            className="flex items-center justify-center gap-2 text-xs font-semibold py-2 px-4 border-gray-300 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 shrink-0 cursor-pointer"
          >
            <Camera className="w-4 h-4 text-blue-600" />
            <span>Scan Book to Lend</span>
          </Button>
        </div>

        {/* 2-Column Workbench: Member on Left, Book Checkout on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Member Identification & Active Borrowing Ledger */}
          <div className="lg:col-span-6 bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                <UserIcon className="w-3.5 h-3.5 text-blue-600" />
                <span>Step 1: Identify Library Member</span>
              </div>
              <h2 className="text-base font-bold text-gray-900">Borrower Verification</h2>
            </div>

            {/* Member Search Bar */}
            <div className="relative">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search by name, email, or Member ID (e.g. BN-MEM-001)..."
                  className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all font-sans"
                />
                {isMemberSearching && (
                  <RefreshCw className="w-3.5 h-3.5 text-gray-400 animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
                )}
              </div>

              {/* Autocomplete Results Dropdown */}
              {memberResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-gray-200 rounded-xl shadow-lg z-20 max-h-56 overflow-y-auto divide-y divide-gray-100">
                  {memberResults.map((m) => (
                    <button
                      key={m._id}
                      type="button"
                      onClick={() => handleSelectMember(m)}
                      className="w-full text-left p-3 hover:bg-blue-50/60 transition-colors flex items-center justify-between text-xs cursor-pointer"
                    >
                      <div>
                        <p className="font-bold text-gray-900">{m.name}</p>
                        <p className="text-gray-500 font-mono text-[11px]">{m.memberId} &bull; {m.email}</p>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 capitalize">
                        {m.role}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Selected Member Profile & Quota Meter */}
            {selectedMember ? (
              <div className="space-y-4 pt-2">
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-gray-200 flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">{selectedMember.name}</h3>
                    <p className="text-xs text-gray-500 font-mono mt-0.5">
                      ID: {selectedMember.memberId} &bull; {selectedMember.email}
                    </p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        <Check className="w-3 h-3" /> Account Active
                      </span>
                      <span className="text-[11px] text-gray-500 capitalize">
                        Role: {selectedMember.role}
                      </span>
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedMember(null);
                      setMemberSearch('');
                      setMemberLoans([]);
                    }}
                    className="text-xs text-gray-500 hover:text-gray-800"
                  >
                    Change
                  </Button>
                </div>

                {/* Borrowing Limit Quota Bar (Enforces 3-book cap) */}
                <div className="p-3.5 rounded-xl border border-gray-200 bg-white space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-gray-700">Borrowing Quota Status</span>
                    <span
                      className={`font-mono font-bold ${
                        isMemberCapReached ? 'text-rose-600' : 'text-blue-700'
                      }`}
                    >
                      {activeMemberLoans.length} of 3 active loans used
                    </span>
                  </div>
                  <div className="w-full bg-gray-150 h-2 rounded-full overflow-hidden flex">
                    <div
                      className={`h-full transition-all duration-300 ${
                        isMemberCapReached
                          ? 'bg-rose-600 w-full'
                          : activeMemberLoans.length === 2
                          ? 'bg-amber-500 w-2/3'
                          : activeMemberLoans.length === 1
                          ? 'bg-blue-600 w-1/3'
                          : 'bg-emerald-500 w-0'
                      }`}
                    />
                  </div>
                  {isMemberCapReached && (
                    <p className="text-[11px] text-rose-700 flex items-center gap-1 font-medium mt-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      Borrowing cap reached. Member must return a book before borrowing another.
                    </p>
                  )}
                </div>

                {/* Member's Current Active Loans Ledger */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Member's Active Checkouts
                  </h4>
                  {activeMemberLoans.length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-gray-200 text-center text-xs text-gray-500">
                      No books currently borrowed by this member.
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden bg-white">
                      {activeMemberLoans.map((loan) => {
                        const isOverdue = new Date() > new Date(loan.dueAt);
                        return (
                          <div key={loan._id} className="p-3 flex items-center justify-between gap-3 text-xs">
                            <div className="min-w-0">
                              <p className="font-bold text-gray-900 truncate">
                                {loan.bookId?.title || 'Unknown Title'}
                              </p>
                              <p className="text-[11px] text-gray-500">
                                Due: <span className={`font-semibold ${isOverdue ? 'text-rose-700' : ''}`}>{formatDate(loan.dueAt)}</span>
                                {loan.renewCount > 0 && ` (Renewed ${loan.renewCount}x)`}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => handleRenewBook(loan._id, loan.bookId?.title)}
                                className="text-[11px] py-1 px-2.5"
                              >
                                Renew
                              </Button>
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => handleReturnBook(loan._id, loan.bookId?.title)}
                                className="text-[11px] py-1 px-2.5 bg-emerald-700 hover:bg-emerald-800 text-white"
                              >
                                Return
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 border border-dashed border-gray-200 rounded-xl text-center space-y-1">
                <UserIcon className="w-8 h-8 text-gray-300 mx-auto" />
                <p className="text-xs font-semibold text-gray-600">No member selected</p>
                <p className="text-[11px] text-gray-400">
                  Search and select a member above to verify loan eligibility.
                </p>
              </div>
            )}
          </div>

          {/* Right Column: Book Selection & Issue Execution */}
          <div className="lg:col-span-6 bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                <span>Step 2: Catalogue Selection &amp; Issue</span>
              </div>
              <h2 className="text-base font-bold text-gray-900">Check Out Item</h2>
            </div>

            {/* Book Search Bar & Quick Camera Scan Button */}
            <div className="relative">
              <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={bookSearch}
                  onChange={(e) => setBookSearch(e.target.value)}
                  placeholder="Search catalogue by title or ISBN..."
                  className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all font-sans"
                />
                {isBookSearching && (
                  <RefreshCw className="w-3.5 h-3.5 text-gray-400 animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
                )}
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setIsBarcodeModalOpen(true);
                  setScannerMode('camera');
                  setScanFeedback(null);
                  setScannedInput('');
                }}
                className="shrink-0 flex items-center gap-1.5 text-xs py-2 px-3 border-gray-300 hover:bg-blue-50 hover:text-blue-700"
              >
                <Camera className="w-3.5 h-3.5 text-blue-600" />
                <span>Scan Barcode</span>
              </Button>
            </div>

              {/* Book Autocomplete Dropdown */}
              {bookResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-gray-200 rounded-xl shadow-lg z-20 max-h-56 overflow-y-auto divide-y divide-gray-100">
                  {bookResults.map((b) => (
                    <button
                      key={b._id}
                      type="button"
                      onClick={() => handleSelectBook(b)}
                      className="w-full text-left p-3 hover:bg-blue-50/60 transition-colors flex items-center justify-between text-xs cursor-pointer"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="font-bold text-gray-900 truncate">{b.title}</p>
                        <p className="text-gray-500 text-[11px] truncate">
                          {b.author} &bull; <span className="font-mono">ISBN: {b.isbn || 'N/A'}</span>
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 font-mono ${
                          b.availableCopies > 0
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {b.availableCopies} / {b.totalCopies} Avail
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Selected Book Preview Card / Stack Preview */}
            {selectedBook || scannedBooks.length > 0 ? (
              <form onSubmit={scannedBooks.length > 1 ? handleBatchIssue : handleIssueBook} className="space-y-4 pt-2">
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-gray-200 flex items-start gap-4">
                  <img
                    src={getBookCoverAsset({ title: (selectedBook || scannedBooks[0]).title })}
                    alt=""
                    className="w-12 h-16 rounded object-cover shadow-2xs shrink-0 border border-gray-200"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-gray-900 truncate">{(selectedBook || scannedBooks[0]).title}</h3>
                    <p className="text-xs text-gray-600 truncate">{(selectedBook || scannedBooks[0]).author}</p>
                    <p className="text-[11px] text-gray-500 font-mono mt-1">
                      Shelf: {(selectedBook || scannedBooks[0]).shelfLocation || 'CS-01'} &bull; ISBN: {(selectedBook || scannedBooks[0]).isbn || 'N/A'}
                    </p>

                    <div className="mt-2 flex items-center gap-2">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full font-mono ${
                          (selectedBook || scannedBooks[0]).availableCopies > 0
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {(selectedBook || scannedBooks[0]).availableCopies > 0
                          ? `${(selectedBook || scannedBooks[0]).availableCopies} copy(ies) ready for checkout`
                          : 'Out of Stock (Zero Copies Available)'}
                      </span>
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    onClick={() => {
                      setSelectedBook(null);
                      setScannedBooks([]);
                      setBookSearch('');
                    }}
                    className="text-xs text-gray-500 hover:text-gray-800"
                  >
                    Clear
                  </Button>
                </div>

                {/* Additional Books in Stack Display on Workbench */}
                {scannedBooks.length > 1 && (
                  <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-blue-900">
                      <span>Additional Books in Lending Stack ({scannedBooks.length - 1} more)</span>
                      <button
                        type="button"
                        onClick={() => setScannedBooks([(selectedBook || scannedBooks[0])])}
                        className="text-[11px] text-gray-500 hover:text-rose-600 font-normal cursor-pointer"
                      >
                        Clear Extra
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {scannedBooks
                        .filter((b) => b._id !== (selectedBook || scannedBooks[0])._id)
                        .map((b) => (
                          <div
                            key={b._id}
                            className="flex items-center justify-between p-2 rounded-lg bg-white border border-blue-150 text-xs shadow-2xs"
                          >
                            <span className="font-semibold text-gray-900 truncate pr-2">
                              {b.title}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setScannedBooks((prev) =>
                                  prev.filter((item) => item._id !== b._id)
                                )
                              }
                              className="text-gray-400 hover:text-rose-600 p-0.5 cursor-pointer"
                              title="Remove"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* Conflict Warnings */}
                {isBookAlreadyLoaned && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center gap-2 font-medium">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Member already has an active checkout for this title.</span>
                  </div>
                )}

                {/* Loan Terms Selector */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-gray-700">
                    Standard Loan Duration
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[7, 14, 28].map((days) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => setLoanPeriodDays(days)}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all text-center cursor-pointer ${
                          loanPeriodDays === days
                            ? 'bg-blue-50 border-blue-600 text-blue-700 shadow-2xs'
                            : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {days} Days
                      </button>
                    ))}
                  </div>
                </div>

                {/* Checkout Submission Button */}
                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={
                      isSubmitting ||
                      !selectedMember ||
                      isMemberCapReached ||
                      isBookAlreadyLoaned ||
                      (selectedBook || scannedBooks[0])?.availableCopies <= 0
                    }
                    className="w-full py-3 text-sm font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-xl shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <span className="flex items-center justify-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Processing Lending Transaction...</span>
                      </span>
                    ) : scannedBooks.length > 1 ? (
                      <span>Lend Stack ({scannedBooks.length} Books) to {selectedMember ? selectedMember.name.split(' ')[0] : 'Member'}</span>
                    ) : (
                      <span>Complete Checkout &amp; Issue Book</span>
                    )}
                  </Button>

                  {selectedBook.availableCopies <= 0 && (
                    <p className="text-[11px] text-rose-600 text-center mt-2 font-medium">
                      Cannot issue: All copies of this title are currently checked out.
                    </p>
                  )}
                  {isMemberCapReached && (
                    <p className="text-[11px] text-rose-600 text-center mt-2 font-medium">
                      Cannot issue: Selected member has reached the maximum borrowing cap (3 active books).
                    </p>
                  )}
                  {isBookAlreadyLoaned && (
                    <p className="text-[11px] text-amber-700 text-center mt-2 font-medium">
                      Cannot issue: This member already has an active loan for this book.
                    </p>
                  )}
                </div>
              </form>
            ) : (
              <div className="p-8 border border-dashed border-gray-200 rounded-xl text-center space-y-1">
                <BookOpen className="w-8 h-8 text-gray-300 mx-auto" />
                <p className="text-xs font-semibold text-gray-600">No book selected</p>
                <p className="text-[11px] text-gray-400">
                  Search and select a title from the library collection above.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* 3. Comprehensive Circulation Activity Log (Dense Institutional Table) */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-gray-900">
                Institutional Circulation Records
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Audit trail of active physical loans, renewals, late penalties, and returned inventory.
              </p>
            </div>

            {/* Status Filter Tabs */}
            <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-xl text-xs">
              {[
                { label: 'All Records', val: '' },
                { label: 'Active', val: 'active' },
                { label: 'Returned', val: 'returned' },
                { label: 'Overdue & Fines', val: 'overdue_fines' },
                { label: 'Waitlist & Holds', val: 'reservations' },
              ].map((tab) => (
                <button
                  key={tab.val}
                  type="button"
                  onClick={() => setStatusFilter(tab.val)}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    statusFilter === tab.val
                      ? 'bg-white text-gray-900 font-bold shadow-2xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Circulation Records Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8F5] border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider text-[10px]">
                {statusFilter === 'reservations' ? (
                  <tr>
                    <th className="py-3 px-4">Reserved Book</th>
                    <th className="py-3 px-4">Member / Patron</th>
                    <th className="py-3 px-4">Queue Position</th>
                    <th className="py-3 px-4">Reserved On</th>
                    <th className="py-3 px-4">Hold Status</th>
                    <th className="py-3 px-4">Hold Expiry</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                ) : (
                  <tr>
                    <th className="py-3 px-4">Book Title &amp; Details</th>
                    <th className="py-3 px-4">Borrower</th>
                    <th className="py-3 px-4">Issued On</th>
                    <th className="py-3 px-4">Due Date</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Late Penalty</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isIssuesLoading ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-gray-400">
                      <RefreshCw className="w-4 h-4 animate-spin mx-auto mb-1" />
                      Loading circulation activity...
                    </td>
                  </tr>
                ) : issues.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-gray-500">
                      No records found matching the active filter.
                    </td>
                  </tr>
                ) : statusFilter === 'reservations' ? (
                  issues.map((record) => {
                    const isWaiting = record.status === 'waiting';
                    const isNotified = record.status === 'notified';
                    const isFulfilled = record.status === 'fulfilled';

                    return (
                      <tr key={record._id} className="hover:bg-gray-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-bold text-gray-900 truncate max-w-xs">
                            {record.bookId?.title || 'Unknown Title'}
                          </p>
                          <p className="text-[11px] text-gray-500 font-mono">
                            ISBN: {record.bookId?.isbn || 'N/A'} &bull; Shelf: {record.bookId?.shelfLocation || 'CS-01'}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-gray-900">{record.userId?.name || 'Member'}</p>
                          <p className="text-[11px] text-gray-500 font-mono">{record.userId?.memberId || 'N/A'}</p>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-blue-700">
                          Position #{record.position}
                        </td>
                        <td className="py-3 px-4 text-gray-600 font-mono">
                          {formatDate(record.createdAt)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              isNotified
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold'
                                : isWaiting
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : isFulfilled
                                ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                : 'bg-gray-100 text-gray-600 border border-gray-200'
                            }`}
                          >
                            {isNotified
                              ? 'Ready for Pickup'
                              : isWaiting
                              ? 'Waiting in Queue'
                              : isFulfilled
                              ? 'Fulfilled (Checked Out)'
                              : 'Cancelled'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-gray-600 text-[11px]">
                          {record.expiresAt ? formatDate(record.expiresAt) : '-'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {(isWaiting || isNotified) && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                handleCancelReservationStaff(record._id, record.bookId?.title)
                              }
                              className="text-[11px] py-1 px-2.5 text-rose-700 hover:bg-rose-50 border-rose-200"
                            >
                              Cancel Hold
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  issues.map((record) => {
                    const isOverdue =
                      record.status !== 'returned' && new Date() > new Date(record.dueAt);
                    const rawFine = record.fineAmount || record.accruedFine || 0;
                    const hasUnpaidFine = rawFine > 0 && !record.finePaid;

                    return (
                      <tr key={record._id} className="hover:bg-gray-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-bold text-gray-900 truncate max-w-xs">
                            {record.bookId?.title || 'Unknown Title'}
                          </p>
                          <p className="text-[11px] text-gray-500 font-mono">
                            ISBN: {record.bookId?.isbn || 'N/A'} &bull; Shelf: {record.bookId?.shelfLocation || 'CS-01'}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-gray-900">{record.userId?.name || 'Member'}</p>
                          <p className="text-[11px] text-gray-500 font-mono">{record.userId?.memberId || 'N/A'}</p>
                        </td>
                        <td className="py-3 px-4 text-gray-600 font-mono">
                          {formatDate(record.issuedAt)}
                        </td>
                        <td className="py-3 px-4 font-mono font-medium">
                          <span className={isOverdue ? 'text-rose-700 font-bold' : 'text-gray-900'}>
                            {formatDate(record.dueAt)}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                              record.status === 'returned'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : isOverdue
                                ? 'bg-rose-50 text-rose-700 border border-rose-200 font-bold'
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}
                          >
                            {record.status === 'returned' ? 'Returned' : isOverdue ? 'Overdue' : 'Active Loan'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono">
                          {rawFine > 0 ? (
                            <div>
                              <span className={`font-bold ${record.finePaid ? 'text-emerald-700' : 'text-rose-700'}`}>
                                ₹{rawFine}
                              </span>
                              <span
                                className={`ml-1.5 text-[10px] px-1.5 py-0.5 rounded font-sans font-semibold ${
                                  record.finePaid
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {record.finePaid ? 'Settled' : 'Unpaid'}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {hasUnpaidFine && (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => openSettlementModal(record)}
                                className="text-[11px] py-1 px-2.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300"
                              >
                                <Receipt className="w-3 h-3 mr-1" />
                                Collect Fine
                              </Button>
                            )}

                            {record.status !== 'returned' && (
                              <>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => handleRenewBook(record._id, record.bookId?.title)}
                                  className="text-[11px] py-1 px-2.5"
                                >
                                  Renew
                                </Button>
                                <Button
                                  variant="primary"
                                  size="sm"
                                  onClick={() => handleReturnBook(record._id, record.bookId?.title)}
                                  className="text-[11px] py-1 px-2.5 bg-emerald-700 hover:bg-emerald-800 text-white"
                                >
                                  Return
                                </Button>
                              </>
                            )}

                            {record.status === 'returned' && !hasUnpaidFine && (
                              <span className="text-[11px] text-gray-400 font-mono">
                                {record.finePaid && record.receiptId ? record.receiptId : formatDate(record.returnedAt)}
                              </span>
                            )}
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

      {/* 4. Fine Settlement Modal (Zero Native Popups) */}
      {settlingRecord && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xl max-w-md w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  {settlementReceipt ? 'Fine Payment Receipt' : 'Collect Late Fee'}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  {settlementReceipt
                    ? 'Official library institutional payment confirmation'
                    : 'Server-verified date calculation & settlement'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSettlingRecord(null);
                  setSettlementReceipt(null);
                }}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            {settlementReceipt ? (
              /* Receipt View */
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
                    <span className="font-bold">Receipt Reference</span>
                    <span className="font-mono font-bold">{settlementReceipt.receiptId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-emerald-800">Amount Paid</span>
                    <span className="font-bold text-sm font-mono">₹{settlementReceipt.amountPaid}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-emerald-800">Payment Mode</span>
                    <span className="font-semibold uppercase">{settlementReceipt.paymentMethod}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-emerald-800">Member</span>
                    <span>{settlementReceipt.member?.name} ({settlementReceipt.member?.memberId})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-emerald-800">Date &amp; Time</span>
                    <span className="font-mono">{new Date(settlementReceipt.paidAt).toLocaleString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    variant="secondary"
                    onClick={handlePrintReceipt}
                    className="w-1/2 text-xs font-semibold flex items-center justify-center gap-1.5 border-gray-300"
                  >
                    <Printer className="w-3.5 h-3.5 text-blue-700" />
                    <span>Print Receipt</span>
                  </Button>
                  <Button
                    variant="primary"
                    onClick={() => {
                      setSettlingRecord(null);
                      setSettlementReceipt(null);
                    }}
                    className="w-1/2 text-xs font-semibold"
                  >
                    Done
                  </Button>
                </div>
              </div>
            ) : (
              /* Payment Form */
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-gray-200 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Book Title</span>
                    <span className="font-bold text-gray-900 truncate max-w-[200px]">
                      {settlingRecord.bookId?.title}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Borrower</span>
                    <span className="font-semibold">{settlingRecord.userId?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Due Date</span>
                    <span className="font-mono">{formatDate(settlingRecord.dueAt)}</span>
                  </div>
                  <div className="flex justify-between border-t border-gray-200 pt-2">
                    <span className="font-semibold text-gray-700">Calculated Penalty</span>
                    <span className="font-bold font-mono text-base text-rose-700">
                      ₹{settlingRecord.calculatedFine}
                    </span>
                  </div>
                </div>

                {/* Payment Method Selector */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-gray-700">
                    Payment Method
                  </label>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {[
                      { id: 'cash', label: 'Cash', icon: Banknote },
                      { id: 'upi', label: 'UPI / QR', icon: Smartphone },
                      { id: 'waiver', label: 'Waiver', icon: ShieldCheck },
                    ].map((mode) => {
                      const Icon = mode.icon;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setPaymentMethod(mode.id)}
                          className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                            paymentMethod === mode.id
                              ? 'bg-blue-50 border-blue-600 text-blue-700 font-bold shadow-2xs'
                              : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{mode.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSettlingRecord(null)}
                    className="w-1/3 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={isSettling}
                    onClick={handleSettleFine}
                    className="w-2/3 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                  >
                    {isSettling ? (
                      <span className="flex items-center justify-center gap-1.5">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Recording Payment...</span>
                      </span>
                    ) : (
                      <span>Collect ₹{settlingRecord.calculatedFine}</span>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Book Barcode Scanner Modal */}
      {isBarcodeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <ScanLine className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">
                    Book Barcode Scanner
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Scan book barcode from rack or student card to lend instantly
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBarcodeModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="flex p-1 bg-gray-100 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => setScannerMode('camera')}
                className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  scannerMode === 'camera'
                    ? 'bg-white text-blue-700 shadow-2xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Live Camera Scanner</span>
              </button>
              <button
                type="button"
                onClick={() => setScannerMode('manual')}
                className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  scannerMode === 'manual'
                    ? 'bg-white text-blue-700 shadow-2xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Keyboard className="w-3.5 h-3.5" />
                <span>USB / Manual Entry</span>
              </button>
            </div>

            {/* Scanner Body: Camera or Manual Form */}
            {scannerMode === 'camera' ? (
              <CameraBarcodeScanner
                onScan={handleBarcodeScan}
                isProcessing={isProcessingScan}
              />
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleBarcodeScan(scannedInput);
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Scan Input or Enter Code
                  </label>
                  <div className="relative">
                    <ScanLine className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      autoFocus
                      value={scannedInput}
                      onChange={(e) => setScannedInput(e.target.value)}
                      placeholder="Scan ISBN or Member ID..."
                      className="w-full pl-9 pr-24 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={isProcessingScan || !scannedInput.trim()}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[11px] py-1 px-3"
                    >
                      {isProcessingScan ? 'Matching...' : 'Lookup'}
                    </Button>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1.5">
                    Compatible with handheld USB / Bluetooth barcode scanners or manual typing.
                  </p>
                </div>
              </form>
            )}

            {/* Live Scanner Feedback */}
            {scanFeedback && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                  scanFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {scanFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span className="font-medium">{scanFeedback.message}</span>
              </div>
            )}

            {/* Multi-Book Lending Stack / Queue Action Panel */}
            {scannedBooks.length > 0 && (
              <div className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/70 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-blue-900">
                      Lending Stack ({scannedBooks.length} book{scannedBooks.length > 1 ? 's' : ''})
                    </span>
                    {selectedMember && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                        {Math.max(0, 3 - activeMemberLoans.length - scannedBooks.length)} slot(s) left
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setScannedBooks([]);
                      setSelectedBook(null);
                    }}
                    className="text-[11px] text-gray-500 hover:text-rose-600 font-semibold cursor-pointer"
                  >
                    Clear Stack
                  </button>
                </div>

                {/* Stacked Items List */}
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                  {scannedBooks.map((b, idx) => (
                    <div
                      key={b._id}
                      className="flex items-center justify-between p-2 rounded-lg bg-white border border-blue-150 text-xs shadow-2xs"
                    >
                      <div className="flex items-center gap-2 min-w-0 pr-2">
                        <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 font-mono font-bold text-[10px] flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-gray-900 truncate">{b.title}</p>
                          <p className="text-[10px] text-gray-500 font-mono">
                            Shelf: {b.shelfLocation || 'CS-01'} &bull; ISBN: {b.isbn || 'N/A'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = scannedBooks.filter((item) => item._id !== b._id);
                          setScannedBooks(updated);
                          if (updated.length > 0) setSelectedBook(updated[updated.length - 1]);
                          else setSelectedBook(null);
                        }}
                        className="text-gray-400 hover:text-rose-600 p-1 shrink-0 cursor-pointer"
                        title="Remove from stack"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Checkout Execution */}
                {selectedMember ? (
                  <div className="pt-2 border-t border-blue-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="text-xs">
                      <span className="text-gray-500">Lend to:</span>{' '}
                      <span className="font-bold text-gray-900">{selectedMember.name}</span>{' '}
                      <span className="font-mono text-gray-500">({selectedMember.memberId})</span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      disabled={isSubmitting || scannedBooks.some((b) => b.availableCopies <= 0)}
                      onClick={handleBatchIssue}
                      className="text-xs bg-blue-700 hover:bg-blue-800 text-white font-semibold py-1.5 px-4 shadow-xs"
                    >
                      {isSubmitting
                        ? 'Issuing Books...'
                        : `Lend All (${scannedBooks.length}) to ${selectedMember.name.split(' ')[0]} Now`}
                    </Button>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-blue-200/60 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-gray-700">
                        Assign borrower to lend {scannedBooks.length} book{scannedBooks.length > 1 ? 's' : ''}:
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsBarcodeModalOpen(false)}
                        className="text-[11px] text-blue-700 hover:underline font-semibold"
                      >
                        Use Main Desk &rarr;
                      </button>
                    </div>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={modalMemberSearch}
                        onChange={(e) => setModalMemberSearch(e.target.value)}
                        placeholder="Search student / borrower name or ID (e.g. Sarah, BN-MEM-001)..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 font-sans"
                      />
                      {modalMemberResults.length > 0 && (
                        <div className="mt-1 bg-white border border-gray-200 rounded-lg shadow-lg divide-y divide-gray-100 max-h-40 overflow-y-auto">
                          {modalMemberResults.map((m) => (
                            <button
                              key={m._id}
                              type="button"
                              onClick={async () => {
                                await handleSelectMember(m);
                                setModalMemberSearch('');
                              }}
                              className="w-full text-left p-2.5 hover:bg-blue-50 text-xs flex items-center justify-between cursor-pointer"
                            >
                              <div>
                                <p className="font-bold text-gray-900">{m.name}</p>
                                <p className="text-[11px] text-gray-500 font-mono">{m.memberId} &bull; {m.email}</p>
                              </div>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                                Select
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* One-Click Quick Presets for Demo / Testing */}
            <div className="pt-2 border-t border-gray-100">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                Quick Demo Scan Codes
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setScannedInput('BN-MEM-001');
                    handleBarcodeScan('BN-MEM-001');
                  }}
                  className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-blue-50 hover:text-blue-700 text-gray-700 border border-gray-200 transition-colors"
                >
                  Card: BN-MEM-001
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScannedInput('9780262033848');
                    handleBarcodeScan('9780262033848');
                  }}
                  className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-blue-50 hover:text-blue-700 text-gray-700 border border-gray-200 transition-colors"
                >
                  ISBN: 9780262033848
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScannedInput('9780132350884');
                    handleBarcodeScan('9780132350884');
                  }}
                  className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-blue-50 hover:text-blue-700 text-gray-700 border border-gray-200 transition-colors"
                >
                  ISBN: 9780132350884
                </button>
              </div>
            </div>

            <div className="pt-1 flex justify-end">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setIsBarcodeModalOpen(false)}
                className="text-xs"
              >
                Close Scanner
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
