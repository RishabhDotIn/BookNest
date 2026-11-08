import React from 'react';
import { Drawer } from '../common/Drawer';
import { Button } from '../common/Button';
import { MapPin, Barcode, Calendar, Layers, CheckCircle2, Edit3, Trash2, BookOpen } from 'lucide-react';
import { formatISBN, formatDate, formatAvailability } from '../../utils/formatters';

export const BookDetailDrawer = ({
  isOpen,
  onClose,
  book,
  onEdit,
  onDelete,
  isStaff,
}) => {
  if (!book) return null;

  const availability = formatAvailability(book.availableCopies, book.totalCopies);

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title="Bibliographic Record">
      <div className="space-y-6">
        {/* Book Cover */}
        <div className="relative w-full max-w-[190px] mx-auto aspect-[2/3] rounded-lg overflow-hidden bg-gray-100 shadow-md">
          <img
            src={book.coverUrl}
            alt={book.title}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src =
                'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=800';
            }}
          />
          <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/20 to-transparent pointer-events-none" />
        </div>

        {/* Title & Author */}
        <div className="text-center">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded select-none">
            {book.category}
          </span>
          <h2 className="text-lg font-bold text-gray-900 tracking-tight leading-snug mt-2">
            {book.title}
          </h2>
          <p className="text-xs text-gray-600 mt-1">by {book.author}</p>
        </div>

        {/* Status Pill Card */}
        <div className="bg-gray-50 p-3.5 rounded-lg border border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                availability.inStock ? 'bg-emerald-600' : 'bg-red-600'
              }`}
            />
            <span className="text-xs font-semibold text-gray-900">
              {availability.label}
            </span>
          </div>

          <span className="text-xs font-mono font-bold text-gray-900">
            {book.availableCopies} of {book.totalCopies} Available
          </span>
        </div>

        {/* Cataloguing Details List */}
        <div className="divide-y divide-gray-100 text-xs border-y border-gray-100">
          <div className="py-2.5 flex items-center justify-between">
            <span className="text-gray-500 flex items-center gap-1.5">
              <Barcode className="w-4 h-4 text-gray-400" />
              <span>ISBN-13</span>
            </span>
            <span className="font-mono font-medium text-gray-900">{formatISBN(book.isbn)}</span>
          </div>

          <div className="py-2.5 flex items-center justify-between">
            <span className="text-gray-500 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-blue-600" />
              <span>Physical Shelf</span>
            </span>
            <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
              {book.shelfLocation}
            </span>
          </div>

          <div className="py-2.5 flex items-center justify-between">
            <span className="text-gray-500 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-gray-400" />
              <span>Accession Volumes</span>
            </span>
            <span className="font-medium text-gray-900">{book.totalCopies} copies</span>
          </div>

          <div className="py-2.5 flex items-center justify-between">
            <span className="text-gray-500 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-gray-400" />
              <span>Catalogued Date</span>
            </span>
            <span className="text-gray-800">{formatDate(book.createdAt)}</span>
          </div>
        </div>

        {/* Staff Actions Footer */}
        {isStaff && (
          <div className="pt-2 flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                onClose();
                onEdit(book);
              }}
              className="flex-1 gap-1.5 font-medium"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Record</span>
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                onClose();
                onDelete(book);
              }}
              className="gap-1.5 font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Deaccession</span>
            </Button>
          </div>
        )}
      </div>
    </Drawer>
  );
};
