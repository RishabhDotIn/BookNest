import React, { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
} from '@tanstack/react-table';
import { ArrowUpDown, Edit3, Trash2, MapPin } from 'lucide-react';
import { formatISBN, formatAvailability } from '../../utils/formatters';

export const BookTable = ({ books, onInspect, onEdit, onDelete, isStaff }) => {
  const [sorting, setSorting] = useState([]);

  const columns = useMemo(
    () => [
      {
        accessorKey: 'title',
        header: 'Title & Author',
        cell: (info) => {
          const book = info.row.original;
          return (
            <div className="flex items-center gap-3 py-1.5">
              <img
                src={book.coverUrl}
                alt=""
                className="w-9 h-12 object-cover rounded bg-gray-100 shadow-xs shrink-0"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src =
                    'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=800';
                }}
              />
              <div className="min-w-0">
                <p
                  className="text-xs font-semibold text-gray-900 tracking-tight truncate hover:text-blue-700 cursor-pointer"
                  onClick={() => onInspect(book)}
                >
                  {book.title}
                </p>
                <p className="text-[11px] text-gray-600 truncate">{book.author}</p>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'isbn',
        header: 'ISBN',
        cell: (info) => (
          <span className="text-xs font-mono text-gray-600">
            {formatISBN(info.getValue())}
          </span>
        ),
      },
      {
        accessorKey: 'category',
        header: 'Discipline',
        cell: (info) => (
          <span className="text-xs text-gray-800 font-medium">
            {info.getValue()}
          </span>
        ),
      },
      {
        accessorKey: 'shelfLocation',
        header: 'Shelf Coordinate',
        cell: (info) => (
          <span className="inline-flex items-center gap-1 text-xs font-mono text-gray-700 bg-gray-100 px-2 py-0.5 rounded">
            <MapPin className="w-3 h-3 text-gray-400" />
            <span>{info.getValue()}</span>
          </span>
        ),
      },
      {
        accessorKey: 'availableCopies',
        header: 'Availability',
        cell: (info) => {
          const book = info.row.original;
          const availability = formatAvailability(book.availableCopies, book.totalCopies);
          return (
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  availability.inStock ? 'bg-emerald-600' : 'bg-red-600'
                }`}
              />
              <span className="text-xs font-medium text-gray-800">
                {book.availableCopies} / {book.totalCopies}
              </span>
            </div>
          );
        },
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: (info) => {
          const book = info.row.original;
          return (
            <div className="flex items-center gap-1.5 justify-end">
              <button
                onClick={() => onInspect(book)}
                className="px-2 py-1 text-xs font-semibold text-blue-700 hover:text-blue-800 hover:bg-blue-50 rounded transition-colors"
              >
                Inspect
              </button>
              {isStaff && (
                <>
                  <button
                    onClick={() => onEdit(book)}
                    className="p-1 rounded text-gray-500 hover:text-blue-700 hover:bg-gray-100 transition-colors"
                    title="Edit book details"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onDelete(book)}
                    className="p-1 rounded text-gray-500 hover:text-red-700 hover:bg-red-50 transition-colors"
                    title="Deaccession book"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          );
        },
      },
    ],
    [onInspect, onEdit, onDelete, isStaff]
  );

  const table = useReactTable({
    data: books,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-gray-200 bg-gray-50">
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-[11px] font-semibold text-gray-600 uppercase tracking-wider select-none"
                  >
                    {header.isPlaceholder ? null : (
                      <div
                        className={
                          header.column.getCanSort()
                            ? 'flex items-center gap-1 cursor-pointer hover:text-gray-900'
                            : ''
                        }
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {header.column.getCanSort() && (
                          <ArrowUpDown className="w-3 h-3 text-gray-400" />
                        )}
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-gray-100">
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className="hover:bg-gray-50/70 transition-colors duration-100"
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-2.5">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
