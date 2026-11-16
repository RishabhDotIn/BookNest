import React from 'react';
import { Link } from 'react-router-dom';
import { BookX, ArrowLeft } from 'lucide-react';
import { Button } from '../components/common/Button';

export const NotFoundPage = () => {
  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center text-center px-4 pt-24 sm:pt-28 pb-12">
      <div className="w-16 h-16 bg-gray-100 border border-gray-200 rounded-2xl flex items-center justify-center text-gray-500 mb-4">
        <BookX className="w-8 h-8 stroke-[1.8]" />
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-gray-900">
        Record Not Found (404)
      </h1>
      <p className="text-xs text-gray-600 mt-1.5 max-w-sm">
        The catalogue coordinate or archive page you requested does not exist or has been relocated.
      </p>

      <Link to="/" className="mt-6">
        <Button variant="primary" size="md" className="gap-2 font-medium">
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Catalogue</span>
        </Button>
      </Link>
    </div>
  );
};
