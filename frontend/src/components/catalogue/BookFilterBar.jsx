import React from 'react';
import { Search, X, LayoutGrid, Table2, Plus } from 'lucide-react';
import { Button } from '../common/Button';

export const BookFilterBar = ({
  search,
  setSearch,
  category,
  setCategory,
  availableOnly,
  setAvailableOnly,
  viewMode,
  setViewMode,
  categories = [],
  onAddBook,
  isStaff,
}) => {
  return (
    <div className="space-y-3.5 mb-6">
      {/* Prominent Bookstore Search Bar & Layout Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Bar */}
        <div className="relative flex-1 max-w-2xl">
          <label htmlFor="book-catalogue-search" className="sr-only">
            Search library collection
          </label>
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            id="book-catalogue-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search catalogue by title, author, or ISBN..."
            className="w-full bg-white text-gray-900 text-sm rounded-lg pl-10 pr-9 py-2.5 border border-gray-300 placeholder:text-gray-400 shadow-xs focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors"
              aria-label="Clear search text"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* View Switcher, Stock Filter & Staff Action */}
        <div className="flex items-center gap-2.5 justify-between sm:justify-end shrink-0">
          {/* In-Stock Filter Toggle */}
          <label className="flex items-center gap-1.5 cursor-pointer select-none text-xs text-gray-700 hover:text-gray-900 transition-colors px-1">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer accent-blue-600"
            />
            <span className="font-medium">In-stock only</span>
          </label>

          {/* Grid / Table View Switcher */}
          <div className="flex items-center bg-white p-0.5 rounded-lg border border-gray-200 shadow-xs">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded transition-colors ${
                viewMode === 'grid'
                  ? 'bg-gray-100 text-gray-900 font-semibold'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
              }`}
              title="Grid view"
              aria-label="Grid layout"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded transition-colors ${
                viewMode === 'table'
                  ? 'bg-gray-100 text-gray-900 font-semibold'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
              }`}
              title="Table view"
              aria-label="Table layout"
            >
              <Table2 className="w-4 h-4" />
            </button>
          </div>

          {/* Staff Add Button */}
          {isStaff && (
            <Button
              variant="primary"
              size="sm"
              onClick={onAddBook}
              className="rounded-lg gap-1.5 font-semibold shadow-xs bg-blue-700 hover:bg-blue-800 text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Book</span>
            </Button>
          )}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
        <button
          type="button"
          onClick={() => setCategory('All')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors select-none ${
            category === 'All'
              ? 'bg-gray-900 text-white shadow-xs'
              : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 hover:text-gray-900'
          }`}
        >
          All Collections
        </button>

        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors select-none ${
              category === cat
                ? 'bg-gray-900 text-white shadow-xs'
                : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
    </div>
  );
};
