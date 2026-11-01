import React from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { AlertCircle } from 'lucide-react';

export const DeleteBookDialog = ({
  isOpen,
  onClose,
  onConfirm,
  book,
  isLoading = false,
}) => {
  if (!book) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Deaccession Book Record"
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <p className="leading-relaxed">
            This will permanently remove <strong>"{book.title}"</strong> and all {book.totalCopies} physical copies from the institutional catalogue.
          </p>
        </div>

        <div className="text-xs text-gray-700 space-y-1 bg-gray-50 p-3 rounded-lg border border-gray-200">
          <p><span className="text-gray-500">Author:</span> {book.author}</p>
          <p><span className="text-gray-500">ISBN:</span> {book.isbn}</p>
          <p><span className="text-gray-500">Shelf Coordinate:</span> {book.shelfLocation}</p>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-200 mt-4">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => onConfirm(book._id)}
            isLoading={isLoading}
          >
            Confirm Deaccession
          </Button>
        </div>
      </div>
    </Modal>
  );
};
