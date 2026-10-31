export const formatISBN = (isbn) => {
  if (!isbn) return '';
  const clean = isbn.replace(/[^0-9X]/gi, '');
  if (clean.length === 13) {
    return `${clean.slice(0, 3)}-${clean.slice(3, 4)}-${clean.slice(4, 7)}-${clean.slice(7, 12)}-${clean.slice(12)}`;
  }
  if (clean.length === 10) {
    return `${clean.slice(0, 1)}-${clean.slice(1, 4)}-${clean.slice(4, 9)}-${clean.slice(9)}`;
  }
  return isbn;
};

export const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(dateStr));
};

export const formatAvailability = (available, total) => {
  if (total === 0) return { label: 'Out of Stock', color: 'rose', inStock: false };
  if (available === 0) return { label: 'All Issued', color: 'rose', inStock: false };
  if (available === total) return { label: 'Fully In Stock', color: 'emerald', inStock: true };
  if (available / total < 0.3) return { label: 'Limited Stock', color: 'amber', inStock: true };
  return { label: `${available}/${total} Available`, color: 'emerald', inStock: true };
};

