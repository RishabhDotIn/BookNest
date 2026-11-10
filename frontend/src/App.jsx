import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { GlassNavbar } from './components/layout/GlassNavbar';
import { Footer } from './components/layout/Footer';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { CataloguePage } from './pages/CataloguePage';
import { BookDetailPage } from './pages/BookDetailPage';
import { DashboardPage } from './pages/DashboardPage';
import { MemberDashboardPage } from './pages/MemberDashboardPage';
import { LibrarianDashboardPage } from './pages/LibrarianDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ManageBooksPage } from './pages/ManageBooksPage';
import { BookFormPage } from './pages/BookFormPage';
import { CirculationPage } from './pages/CirculationPage';

export function App() {
  useEffect(() => {
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.classList.remove('dark');
    localStorage.removeItem('booknest_theme');
  }, []);

  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <div className="min-h-screen flex flex-col justify-between bg-bg-secondary text-label-primary">
            <GlassNavbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<div className="p-8 text-center">BookNest System Initialized</div>} />
                <Route path="/catalogue" element={<CataloguePage />} />
                <Route path="/books/:id" element={<BookDetailPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/circulation" element={<ProtectedRoute allowedRoles={['librarian', 'admin']}><CirculationPage /></ProtectedRoute>} />
                <Route path="/librarian/circulation" element={<ProtectedRoute allowedRoles={['librarian', 'admin']}><CirculationPage /></ProtectedRoute>} />
                <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['member', 'librarian', 'admin']}><DashboardPage /></ProtectedRoute>} />
                <Route path="/member/dashboard" element={<ProtectedRoute allowedRoles={['member', 'librarian', 'admin']}><MemberDashboardPage /></ProtectedRoute>} />
                <Route path="/librarian/dashboard" element={<ProtectedRoute allowedRoles={['librarian', 'admin']}><LibrarianDashboardPage /></ProtectedRoute>} />
                <Route path="/librarian/books" element={<ProtectedRoute allowedRoles={['librarian', 'admin']}><ManageBooksPage /></ProtectedRoute>} />
                <Route path="/librarian/books/new" element={<ProtectedRoute allowedRoles={['librarian', 'admin']}><BookFormPage /></ProtectedRoute>} />
                <Route path="/librarian/books/:id/edit" element={<ProtectedRoute allowedRoles={['librarian', 'admin']}><BookFormPage /></ProtectedRoute>} />
                <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboardPage /></ProtectedRoute>} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
