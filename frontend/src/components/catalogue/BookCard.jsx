import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit3, Trash2 } from 'lucide-react';
import { formatAvailability } from '../../utils/formatters';
import { getBookCoverAsset } from '../../utils/covers';

export const BookCard = ({ book, onInspect, onEdit, onDelete, isStaff }) => {
  const navigate = useNavigate();
  const { title, author, category, totalCopies, availableCopies } = book;
  const availability = formatAvailability(availableCopies, totalCopies);
  const resolvedCover = getBookCoverAsset(book);

  const handleClick = () => {
    if (onInspect) {
      onInspect(book);
    } else {
      navigate(`/books/${book._id}`);
    }
  };

  const getStatusDotColor = () => {
    if (availableCopies === 0) return 'bg-red-500';
    if (availableCopies < totalCopies) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  return (
    <article
      onClick={handleClick}
      className="group relative bg-white rounded-2xl border border-gray-100 p-3 sm:p-3.5 flex flex-col justify-between shadow-xs hover:shadow-md hover:border-blue-200 transition-all duration-200 cursor-pointer select-none"
    >
      <div>
        {/* Book Cover Container - Standard Bookstore 3:4 Ratio */}
        <div className="relative w-full aspect-[3/4] rounded-xl overflow-hidden bg-gray-50 mb-2.5 shadow-xs">
          <img
            src={resolvedCover}
            alt={`Cover of ${title}`}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            loading="lazy"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = getBookCoverAsset({ title, author, category });
            }}
          />

          {/* Natural book spine shadow along left edge */}
          <div className="absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/15 via-black/5 to-transparent pointer-events-none" />
        </div>

        {/* Bibliographic Info (Screen 1 & 2 Reference Target) */}
        <div className="space-y-0.5">
          <h3
            className="text-xs sm:text-sm font-bold text-gray-900 leading-snug line-clamp-2 min-h-[2.4rem] group-hover:text-blue-600 transition-colors"
            title={title}
          >
            {title}
          </h3>

          <p className="text-[11px] sm:text-xs text-gray-500 line-clamp-1" title={author}>
            {author}
          </p>

          <p className="text-[11px] text-gray-400 line-clamp-1 pt-0.5">
            {category}
          </p>

          <div className="flex items-center gap-1.5 font-medium pt-1.5">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${getStatusDotColor()}`}
            />
            <span className="text-[11px] text-gray-600 font-medium">
              {availableCopies}/{totalCopies} available
            </span>
          </div>
        </div>
      </div>

      {/* Staff Quick Action Triggers (if staff) */}
      {isStaff && (
        <div className="pt-2 mt-2 border-t border-gray-100 flex items-center justify-end text-xs">
          <div
            className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => onEdit(book)}
              className="p-1 rounded text-gray-400 hover:text-blue-700 hover:bg-gray-100 transition-colors"
              title="Edit book details"
              aria-label={`Edit ${title}`}
            >
              <Edit3 className="w-3 h-3" />
            </button>
            <button
              onClick={() => onDelete(book)}
              className="p-1 rounded text-gray-400 hover:text-red-700 hover:bg-red-50 transition-colors"
              title="Deaccession book"
              aria-label={`Delete ${title}`}
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </article>
  );
};
