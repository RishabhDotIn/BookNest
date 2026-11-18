import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { GlassNavbar } from './components/layout/GlassNavbar';
import { Footer } from './components/layout/Footer';
import { ProtectedRoute } from './components/common/ProtectedRoute';

// Screen Pages
import { HomePage } from './pages/HomePage';
import { CataloguePage } from './pages/CataloguePage';
import { LibrarianDashboardPage } from './pages/LibrarianDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { BookDetailPage } from './pages/BookDetailPage';
import { BookFormPage } from './pages/BookFormPage';
import { ManageBooksPage } from './pages/ManageBooksPage';
import { MemberDashboardPage } from './pages/MemberDashboardPage';
import { CirculationPage } from './pages/CirculationPage';
import { ReportsPage } from './pages/ReportsPage';
import { ManageUsersPage } from './pages/ManageUsersPage';

import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  // Lock application permanently to light mode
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
            {/* Floating Apple Liquid Glass Navbar */}
            <GlassNavbar />

            <main className="flex-1">
              <Routes>
                {/* Home Landing Page */}
                <Route path="/" element={<HomePage />} />

                {/* Dedicated Catalogue & Holdings Discovery */}
                <Route path="/catalogue" element={<CataloguePage />} />

                {/* Book Details */}
                <Route path="/books/:id" element={<BookDetailPage />} />

                {/* Authentication */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                {/* Circulation Desk (Librarian & Admin) */}
                <Route
                  path="/circulation"
                  element={
                    <ProtectedRoute allowedRoles={['librarian', 'admin']}>
                      <CirculationPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/librarian/circulation"
                  element={
                    <ProtectedRoute allowedRoles={['librarian', 'admin']}>
                      <CirculationPage />
                    </ProtectedRoute>
                  }
                />

                {/* Institutional Analytics & Reports */}
                <Route
                  path="/reports"
                  element={
                    <ProtectedRoute allowedRoles={['librarian', 'admin']}>
                      <ReportsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/reports"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <ReportsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/librarian/reports"
                  element={
                    <ProtectedRoute allowedRoles={['librarian', 'admin']}>
                      <ReportsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Member Dashboard */}
                <Route
                  path="/member/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['member', 'librarian', 'admin']}>
                      <MemberDashboardPage />
                    </ProtectedRoute>
                  }
                />

                {/* Librarian Workspace */}
                <Route
                  path="/librarian/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['librarian', 'admin']}>
                      <LibrarianDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/librarian/books"
                  element={
                    <ProtectedRoute allowedRoles={['librarian', 'admin']}>
                      <ManageBooksPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/librarian/books/new"
                  element={
                    <ProtectedRoute allowedRoles={['librarian', 'admin']}>
                      <BookFormPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/librarian/books/:id/edit"
                  element={
                    <ProtectedRoute allowedRoles={['librarian', 'admin']}>
                      <BookFormPage />
                    </ProtectedRoute>
                  }
                />

                {/* Admin Workspace */}
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/books"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <ManageBooksPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/books/new"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <BookFormPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/books/:id/edit"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <BookFormPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <ManageUsersPage />
                    </ProtectedRoute>
                  }
                />

                {/* 404 Error Route */}
                <Route path="/404" element={<NotFoundPage />} />
                <Route path="*" element={<Navigate to="/404" replace />} />
              </Routes>
            </main>

            <Footer />
          </div>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
