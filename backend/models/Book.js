import mongoose from 'mongoose';

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Book title is required'],
      trim: true,
      maxlength: [250, 'Title cannot exceed 250 characters'],
      index: true,
    },
    author: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
      maxlength: [200, 'Author name cannot exceed 200 characters'],
      index: true,
    },
    isbn: {
      type: String,
      required: false,
      unique: true,
      sparse: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      index: true,
    },
    coverUrl: {
      type: String,
      default: '/covers/clean-code.svg',
    },
    totalCopies: {
      type: Number,
      required: [true, 'Total copies count is required'],
      min: [1, 'Total copies must be at least 1'],
      default: 1,
    },
    availableCopies: {
      type: Number,
      required: [true, 'Available copies count is required'],
      min: [0, 'Available copies cannot be negative'],
      validate: {
        validator: function (val) {
          return val <= this.totalCopies;
        },
        message: 'Available copies ({VALUE}) cannot exceed total copies',
      },
    },
    shelfLocation: {
      type: String,
      required: [true, 'Shelf location is required (e.g. CS-04-B)'],
      trim: true,
      uppercase: true,
    },
    publisher: {
      type: String,
      trim: true,
      default: '',
    },
    publishedYear: {
      type: String,
      trim: true,
      default: '',
    },
    asin: {
      type: String,
      trim: true,
      uppercase: true,
      sparse: true,
      index: true,
    },
    importSource: {
      type: String,
      default: 'manual',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Full-text compound index for instantaneous multi-attribute search
bookSchema.index({ title: 'text', author: 'text', isbn: 'text' });
// Compound index for category and stock filtering
bookSchema.index({ category: 1, availableCopies: 1 });
// Performance index for default recency sorting without in-memory sort buffer overflow
bookSchema.index({ createdAt: -1 });
bookSchema.index({ category: 1, createdAt: -1 });
bookSchema.index({ availableCopies: 1, totalCopies: -1, createdAt: -1 });

bookSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export const Book = mongoose.model('Book', bookSchema);

