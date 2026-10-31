import React from 'react';
import { BookCard } from './BookCard';
import { Skeleton } from '../common/Skeleton';
import { BookX, RotateCcw } from 'lucide-react';
import { Button } from '../common/Button';

export const BookGrid = ({
  books,
  isLoading,
  onInspect,
  onEdit,
  onDelete,
  isStaff,
  onResetFilters,
}) => {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
        {Array.from({ length: 10 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white rounded-lg border border-gray-200 p-3 space-y-3"
          >
            <Skeleton className="w-full aspect-[2/3] rounded-md" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-3 w-1/2" />
            <div className="pt-2 border-t border-gray-100 flex justify-between">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-3 w-1/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!books || books.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-10 text-center max-w-md mx-auto my-12 shadow-xs">
        <div className="w-12 h-12 bg-gray-50 border border-gray-200 rounded-full flex items-center justify-center mx-auto mb-3 text-gray-500">
          <BookX className="w-6 h-6 stroke-[1.8]" />
        </div>
        <h3 className="text-base font-bold text-gray-900 tracking-tight">
          No Titles Found
        </h3>
        <p className="text-xs text-gray-600 mt-1 max-w-xs mx-auto">
          No collection records matched your filter criteria. Try adjusting your query or resetting category filters.
        </p>
        {onResetFilters && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onResetFilters}
            className="mt-4 gap-1.5 font-medium"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Search & Filters</span>
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
      {books.map((book) => (
        <BookCard
          key={book._id}
          book={book}
          onInspect={onInspect}
          onEdit={onEdit}
          onDelete={onDelete}
          isStaff={isStaff}
        />
      ))}
    </div>
  );
};
