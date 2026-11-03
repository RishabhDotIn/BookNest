import React from 'react';
import { Skeleton } from '../common/Skeleton';

export const StatCard = ({ label, value, detail, isLoading }) => {
  return (
    <div className="bg-white border border-gray-200/90 rounded-lg px-3.5 py-2.5 shadow-xs transition-shadow hover:shadow-sm">
      <div className="text-[11px] font-medium text-gray-500 tracking-wider uppercase select-none">
        {label}
      </div>

      {isLoading ? (
        <div className="my-1">
          <Skeleton className="h-5 w-14" />
        </div>
      ) : (
        <div className="text-lg font-bold tracking-tight text-gray-900 my-0.5 font-mono">
          {typeof value === 'number' ? value.toLocaleString() : value || 0}
        </div>
      )}

      {detail && (
        <div className="text-[11px] text-gray-500 font-normal truncate select-none">
          {detail}
        </div>
      )}
    </div>
  );
};
