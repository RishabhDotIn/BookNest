import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  BookOpen,
  Lock,
  Mail,
  Eye,
  EyeOff,
  CheckCircle2,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Button } from '../components/common/Button';

export const LoginPage = () => {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Quick fill handler for reviewer / demo evaluation
  const handleDemoFill = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!email.trim()) newErrors.email = 'Institutional email is required';
    if (!password) newErrors.password = 'Password is required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);
    try {
      const user = await login(email, password);
      addToast({
        type: 'success',
        message: `Welcome back, ${user.name}`,
      });
      if (user.role === 'admin') {
        navigate('/admin/dashboard');
      } else if (user.role === 'librarian') {
        navigate('/librarian/dashboard');
      } else {
        navigate('/member/dashboard');
      }
    } catch (err) {
      addToast({
        type: 'error',
        message: err.message || 'Invalid email or password',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full min-h-[calc(100vh-64px)] flex items-center justify-center py-10 px-4 sm:px-6 bg-slate-50 text-slate-900">
      {/* 2-Column Responsive Card */}
      <div className="w-full max-w-4xl bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden grid grid-cols-1 md:grid-cols-12 my-auto">
        {/* Left Column: Institutional Information & Evaluator Quick Fill */}
        <div className="md:col-span-5 bg-slate-100/70 p-6 sm:p-8 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <span className="font-extrabold text-sm text-slate-900">
                BookNest Institutional Library
              </span>
            </div>

            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900">
                University Circulation Portal
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Access catalog holdings, review active checkout dates, and manage account standing across campus libraries.
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>3 concurrent physical titles maximum</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>14-day borrowing duration with renewals</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>FIFO waitlists on zero-stock books</span>
              </div>
            </div>
          </div>

          {/* Reviewer / Evaluator Demo Credentials */}
          <div className="pt-4 border-t border-slate-200 space-y-2">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Quick Evaluator Sign-In
            </p>
            <div className="grid grid-cols-3 gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => handleDemoFill('admin@booknest.edu', 'AdminPass2026!')}
                className="py-1.5 px-2 bg-white hover:bg-slate-200 border border-slate-200 rounded-lg text-slate-800 font-semibold text-center transition-colors cursor-pointer"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => handleDemoFill('librarian@booknest.edu', 'LibrarianPass2026!')}
                className="py-1.5 px-2 bg-white hover:bg-slate-200 border border-slate-200 rounded-lg text-slate-800 font-semibold text-center transition-colors cursor-pointer"
              >
                Librarian
              </button>
              <button
                type="button"
                onClick={() => handleDemoFill('member@booknest.edu', 'MemberPass2026!')}
                className="py-1.5 px-2 bg-white hover:bg-slate-200 border border-slate-200 rounded-lg text-slate-800 font-semibold text-center transition-colors cursor-pointer"
              >
                Member
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Authentication Form */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <div className="mb-6">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Sign In to Your Account
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Enter your institutional email address and password to continue.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Institutional Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: null }));
                  }}
                  placeholder="e.g. member@booknest.edu"
                  autoComplete="email"
                  className={`w-full bg-white border ${
                    errors.email ? 'border-red-600 ring-1 ring-red-600' : 'border-slate-300'
                  } rounded-xl pl-9 pr-3.5 py-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700 transition-all font-sans`}
                />
              </div>
              {errors.email && (
                <p className="text-[11px] text-red-600 mt-1 font-medium">{errors.email}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: null }));
                  }}
                  placeholder="Enter account password"
                  autoComplete="current-password"
                  className={`w-full bg-white border ${
                    errors.password ? 'border-red-600 ring-1 ring-red-600' : 'border-slate-300'
                  } rounded-xl pl-9 pr-10 py-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700 transition-all font-sans`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-[11px] text-red-600 mt-1 font-medium">{errors.password}</p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              disabled={isLoading}
              className="w-full bg-blue-700 hover:bg-blue-800 text-white font-semibold py-2.5 rounded-xl text-xs sm:text-sm shadow-2xs mt-2"
            >
              {isLoading ? 'Signing In...' : 'Sign In'}
            </Button>
          </form>

          <div className="pt-5 mt-5 border-t border-slate-100 text-center text-xs text-slate-500">
            <span>New library patron? </span>
            <Link
              to="/register"
              className="font-semibold text-blue-700 hover:text-blue-800 hover:underline"
            >
              Register institutional account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
