import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { bookService } from '../services/bookService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Image, MapPin, UploadCloud, ArrowLeft, Check, AlertCircle, RefreshCw, Search } from 'lucide-react';
import { getBookCoverAsset } from '../utils/covers';

const PRESET_CATEGORIES = [
  'Technology',
  'Computer Science',
  'Literature',
  'Science',
  'Philosophy',
  'Mathematics',
  'History',
  'Design',
  'Self Help',
];

export const BookFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const isEdit = Boolean(id);

  const [formData, setFormData] = useState({
    title: '',
    author: '',
    isbn: '',
    category: 'Technology',
    coverUrl: '',
    totalCopies: 5,
    availableCopies: 5,
    shelfLocation: 'TECH-01-A',
    publisher: '',
    publishedYear: '',
  });

  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(isEdit);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [categoriesList, setCategoriesList] = useState(PRESET_CATEGORIES);
  const fileInputRef = React.useRef(null);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast('Image file size must be less than 5 MB.', 'error');
      return;
    }

    setIsUploading(true);
    try {
      const res = await bookService.uploadCover(file);
      if (res.success && res.data?.url) {
        setFormData((prev) => ({ ...prev, coverUrl: res.data.url }));
        showToast('Cover image successfully uploaded to Cloudinary CDN.', 'success');
      }
    } catch (err) {
      showToast(err.message || 'Failed to upload image to Cloudinary.', 'error');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleIsbnLookup = async () => {
    const cleanIsbn = formData.isbn.replace(/[^0-9X]/gi, '');
    if (!cleanIsbn || cleanIsbn.length < 9) {
      showToast('Please enter a valid 10 or 13-digit ISBN to look up.', 'error');
      return;
    }

    setIsLookingUp(true);
    try {
      const res = await bookService.lookupBookByIsbn(cleanIsbn);
      if (res.success && res.data) {
        const meta = res.data;
        setFormData((prev) => ({
          ...prev,
          title: meta.title || prev.title,
          author: meta.author || prev.author,
          publisher: meta.publisher || prev.publisher,
          publishedYear: meta.publishedYear || prev.publishedYear,
          category: meta.category && categoriesList.includes(meta.category) ? meta.category : prev.category,
          coverUrl: meta.coverUrl || prev.coverUrl,
        }));
        showToast(res.message || 'Book metadata populated successfully!', 'success');
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'ISBN lookup failed.';
      showToast(msg, 'error');
    } finally {
      setIsLookingUp(false);
    }
  };

  useEffect(() => {
    const fetchDbCategories = async () => {
      try {
        const statsRes = await bookService.getStats();
        if (statsRes.success && Array.isArray(statsRes.data?.categories) && statsRes.data.categories.length > 0) {
          const merged = Array.from(new Set([...statsRes.data.categories, ...PRESET_CATEGORIES])).sort();
          setCategoriesList(merged);
        }
      } catch (e) {
        // Fallback to presets if stats fail
      }
    };
    fetchDbCategories();
  }, []);

  useEffect(() => {
    if (isEdit) {
      const loadBook = async () => {
        setIsFetching(true);
        try {
          const res = await bookService.getBookById(id);
          if (res.success && res.data?.book) {
            const b = res.data.book;
            setFormData({
              title: b.title || '',
              author: b.author || '',
              isbn: b.isbn || '',
              category: b.category || 'Technology',
              coverUrl: b.coverUrl || '',
              totalCopies: b.totalCopies ?? 1,
              availableCopies: b.availableCopies ?? 1,
              shelfLocation: b.shelfLocation || '',
              publisher: b.publisher || '',
              publishedYear: b.publishedYear || '',
            });
          }
        } catch (err) {
          showToast(err.message || 'Failed to load book details', 'error');
        } finally {
          setIsFetching(false);
        }
      };

      loadBook();
    }
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'totalCopies') {
        const val = parseInt(value, 10) || 1;
        next.totalCopies = val;
        // Keep available copies in sync if creating a new book
        if (!isEdit) next.availableCopies = val;
      }
      if (name === 'availableCopies') {
        next.availableCopies = parseInt(value, 10) || 0;
      }
      return next;
    });

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!formData.title.trim()) newErrors.title = 'Title is required';
    if (!formData.author.trim()) newErrors.author = 'Author name is required';
    if (!formData.isbn.trim()) newErrors.isbn = 'ISBN is required';
    if (!formData.category.trim()) newErrors.category = 'Category is required';
    if (!formData.shelfLocation.trim()) newErrors.shelfLocation = 'Shelf coordinate is required (e.g. SLF-02-B)';
    if (formData.totalCopies < 1) newErrors.totalCopies = 'Total copies must be at least 1';
    if (formData.availableCopies < 0) newErrors.availableCopies = 'Available copies cannot be negative';
    if (formData.availableCopies > formData.totalCopies) {
      newErrors.availableCopies = `Cannot exceed total copies (${formData.totalCopies})`;
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);
    try {
      if (isEdit) {
        await bookService.updateBook(id, formData);
        showToast('Book record updated successfully', 'success');
      } else {
        await bookService.createBook(formData);
        showToast('New book successfully added to catalogue', 'success');
      }

      const returnPath = user?.role === 'admin' ? '/admin/books' : '/librarian/books';
      navigate(returnPath);
    } catch (err) {
      showToast(err.message || 'Operation failed', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const backPath = user?.role === 'admin' ? '/admin/books' : '/librarian/books';

  if (isFetching) {
    return (
      <div className="max-w-4xl mx-auto px-4 pt-24 sm:pt-28 pb-16 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="w-full bg-slate-50 min-h-screen pb-20 text-slate-900">
      {/* Header */}
      <section className="bg-white border-b border-slate-200 py-6 sm:py-8 mb-8 select-none">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="mb-2">
            <Link
              to={backPath}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Manage Books</span>
            </Link>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {isEdit ? 'Edit Bibliographic Record' : 'Catalogue New Book'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            {isEdit
              ? 'Update library inventory copies, publication details, and shelf coordinates.'
              : 'Register a new book into the institutional catalogue with automatic ISBN bibliographic auto-fill.'}
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* Main Form Surface (Screen 5 Mockup Layout) */}
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-10 shadow-xs space-y-8">
        {/* Top 2-Column Grid: Left Cover + Right Bibliographic */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Left Column: Book Cover URL & Live Preview (Screen 5 Style) */}
          <div className="md:col-span-5 space-y-4">
            <h2 className="text-sm font-bold text-gray-900 tracking-tight">Book Cover</h2>

            <div className="flex gap-4 items-start">
              {/* Cover Upload & URL Input */}
              <div className="flex-1 space-y-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="hidden"
                />

                <div
                  onClick={() => !isUploading && fileInputRef.current?.click()}
                  className="border border-dashed border-gray-300 rounded-2xl p-4 text-center bg-gray-50/60 hover:bg-blue-50/50 hover:border-blue-400 transition-all cursor-pointer group select-none"
                  title="Click to select an image from your device to upload to Cloudinary CDN"
                >
                  {isUploading ? (
                    <div className="py-1">
                      <RefreshCw className="w-5 h-5 text-blue-700 animate-spin mx-auto mb-1.5" />
                      <p className="text-xs font-bold text-blue-700">Uploading to Cloudinary...</p>
                    </div>
                  ) : (
                    <>
                      <UploadCloud className="w-6 h-6 text-gray-400 group-hover:text-blue-700 mx-auto mb-1.5 transition-colors" />
                      <p className="text-xs font-semibold text-gray-700 group-hover:text-blue-700 transition-colors">
                        Upload cover image
                      </p>
                      <p className="text-[11px] text-gray-400">Click to browse device (JPG, PNG, WebP)</p>
                    </>
                  )}
                </div>

                <div className="relative">
                  <input
                    type="text"
                    name="coverUrl"
                    value={formData.coverUrl}
                    onChange={handleChange}
                    placeholder="or paste image URL (https://...)"
                    className="w-full text-xs bg-gray-50 px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:border-blue-600 focus:bg-white text-gray-900 font-mono"
                  />
                  {formData.coverUrl && (
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 pointer-events-none">
                      Cover Set
                    </span>
                  )}
                </div>
              </div>

              {/* Live Preview Card */}
              <div className="w-28 aspect-[3/4] rounded-xl overflow-hidden bg-gray-100 shadow-md border border-gray-200 shrink-0 relative">
                <img
                  src={formData.coverUrl || getBookCoverAsset({ title: formData.title })}
                  alt="Live Cover Preview"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = getBookCoverAsset({ title: formData.title });
                  }}
                />
                <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-r from-black/25 to-transparent pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Right Column: Bibliographic Details (Screen 5 Style) */}
          <div className="md:col-span-7 space-y-4">
            <h2 className="text-sm font-bold text-gray-900 tracking-tight">Bibliographic Details</h2>

            {/* Title */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. Atomic Habits"
                className={`w-full bg-white text-sm px-3.5 py-2 rounded-xl border ${
                  errors.title ? 'border-red-500' : 'border-gray-200'
                } focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600`}
              />
              {errors.title && <p className="text-[11px] text-red-600 mt-1">{errors.title}</p>}
            </div>

            {/* Author */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Author <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="author"
                value={formData.author}
                onChange={handleChange}
                placeholder="e.g. James Clear"
                className={`w-full bg-white text-sm px-3.5 py-2 rounded-xl border ${
                  errors.author ? 'border-red-500' : 'border-gray-200'
                } focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600`}
              />
              {errors.author && <p className="text-[11px] text-red-600 mt-1">{errors.author}</p>}
            </div>

            {/* ISBN */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-gray-700">
                  ISBN <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleIsbnLookup}
                  disabled={isLookingUp || !formData.isbn || formData.isbn.trim().length < 9}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-800 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer transition-colors"
                  title="Query Open Library & Google Books to auto-fill title, author, publisher and cover"
                >
                  {isLookingUp ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>{isLookingUp ? 'Fetching Metadata...' : 'Auto-Fill from ISBN'}</span>
                </button>
              </div>
              <input
                type="text"
                name="isbn"
                value={formData.isbn}
                onChange={handleChange}
                placeholder="e.g. 9780132350884"
                className={`w-full bg-white text-sm px-3.5 py-2 rounded-xl border font-mono ${
                  errors.isbn ? 'border-red-500' : 'border-gray-200'
                } focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600`}
              />
              {errors.isbn && <p className="text-[11px] text-red-600 mt-1">{errors.isbn}</p>}
            </div>

            {/* Category Select Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full bg-white text-sm px-3.5 py-2 rounded-xl border border-gray-200 focus:outline-none focus:border-blue-600"
              >
                {categoriesList.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Bottom Section: Collection & Inventory (Screen 5 Style) */}
        <div className="pt-6 border-t border-gray-100 space-y-4">
          <h2 className="text-sm font-bold text-gray-900 tracking-tight">Collection & Inventory</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Total Copies */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Total Copies <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                name="totalCopies"
                value={formData.totalCopies}
                onChange={handleChange}
                className="w-full bg-white text-sm px-3.5 py-2 rounded-xl border border-gray-200 focus:outline-none focus:border-blue-600 font-mono"
              />
              {errors.totalCopies && <p className="text-[11px] text-red-600 mt-1">{errors.totalCopies}</p>}
            </div>

            {/* Available Copies */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Available Copies <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                max={formData.totalCopies}
                name="availableCopies"
                value={formData.availableCopies}
                onChange={handleChange}
                className="w-full bg-white text-sm px-3.5 py-2 rounded-xl border border-gray-200 focus:outline-none focus:border-blue-600 font-mono"
              />
              {errors.availableCopies && <p className="text-[11px] text-red-600 mt-1">{errors.availableCopies}</p>}
            </div>

            {/* Shelf Location */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Shelf Location <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  name="shelfLocation"
                  value={formData.shelfLocation}
                  onChange={handleChange}
                  placeholder="SLF-02-B"
                  className="w-full bg-white text-sm pl-9 pr-3.5 py-2 rounded-xl border border-gray-200 focus:outline-none focus:border-blue-600 font-mono"
                />
              </div>
              <p className="text-[10px] text-gray-400 mt-1">e.g. CS-01-A or shelf identifier</p>
              {errors.shelfLocation && <p className="text-[11px] text-red-600 mt-1">{errors.shelfLocation}</p>}
            </div>
          </div>
        </div>

        {/* Footer Buttons (Screen 5 Mockup Style) */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
          <Button
            type="button"
            variant="ghost"
            size="md"
            onClick={() => navigate(backPath)}
            disabled={isLoading}
            className="rounded-xl font-semibold text-gray-600"
          >
            Cancel
          </Button>

          <Button
            type="submit"
            variant="accent"
            size="md"
            isLoading={isLoading}
            className="rounded-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white px-6 shadow-xs"
          >
            {isEdit ? 'Save Changes' : 'Add Book'}
          </Button>
        </div>
      </form>
      </div>
    </div>
  );
};

