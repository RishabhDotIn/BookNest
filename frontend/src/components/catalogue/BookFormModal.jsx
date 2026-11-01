import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';

export const BookFormModal = ({ isOpen, onClose, onSubmit, initialBook = null, isLoading = false }) => {
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    isbn: '',
    category: '',
    totalCopies: 1,
    shelfLocation: '',
    coverUrl: '',
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialBook) {
      setFormData({
        title: initialBook.title || '',
        author: initialBook.author || '',
        isbn: initialBook.isbn || '',
        category: initialBook.category || '',
        totalCopies: initialBook.totalCopies || 1,
        shelfLocation: initialBook.shelfLocation || '',
        coverUrl: initialBook.coverUrl || '',
      });
    } else {
      setFormData({
        title: '',
        author: '',
        isbn: '',
        category: 'Technology',
        totalCopies: 3,
        shelfLocation: 'CS-01-A',
        coverUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=800',
      });
    }
    setErrors({});
  }, [initialBook, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'totalCopies' ? parseInt(value, 10) || 1 : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!formData.title.trim()) newErrors.title = 'Title is required';
    if (!formData.author.trim()) newErrors.author = 'Author is required';
    if (!formData.isbn.trim()) newErrors.isbn = 'ISBN is required';
    if (!formData.category.trim()) newErrors.category = 'Category is required';
    if (!formData.shelfLocation.trim()) newErrors.shelfLocation = 'Shelf coordinate is required (e.g. CS-04-B)';
    if (formData.totalCopies < 1) newErrors.totalCopies = 'Total copies must be at least 1';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSubmit(formData);
  };

  const isEdit = !!initialBook;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Bibliographic Record' : 'Add Book to Collection'}
      subtitle={isEdit ? `ISBN: ${initialBook.isbn}` : 'Register a new physical volume in the institutional catalogue'}
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <Input
          label="Book Title"
          name="title"
          value={formData.title}
          onChange={handleChange}
          error={errors.title}
          placeholder="e.g. Designing Data-Intensive Applications"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Author"
            name="author"
            value={formData.author}
            onChange={handleChange}
            error={errors.author}
            placeholder="e.g. Martin Kleppmann"
          />

          <Input
            label="ISBN-13 / ISBN-10"
            name="isbn"
            value={formData.isbn}
            onChange={handleChange}
            error={errors.isbn}
            placeholder="e.g. 9781449373320"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Discipline"
            name="category"
            value={formData.category}
            onChange={handleChange}
            error={errors.category}
            placeholder="e.g. Technology"
          />

          <Input
            label="Accession Copies"
            name="totalCopies"
            type="number"
            min="1"
            value={formData.totalCopies}
            onChange={handleChange}
            error={errors.totalCopies}
          />

          <Input
            label="Shelf Coordinate"
            name="shelfLocation"
            value={formData.shelfLocation}
            onChange={handleChange}
            error={errors.shelfLocation}
            placeholder="e.g. CS-02-A"
          />
        </div>

        <Input
          label="Cover Image URL"
          name="coverUrl"
          value={formData.coverUrl}
          onChange={handleChange}
          helperText="Direct image URL (JPG / PNG / WebP)"
          placeholder="https://..."
        />

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-separator mt-5">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button variant="accent" size="sm" type="submit" isLoading={isLoading}>
            {isEdit ? 'Save Changes' : 'Register Volume'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
