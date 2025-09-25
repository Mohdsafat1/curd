const express = require('express');
const app = express();

// Middleware to parse JSON
app.use(express.json());

// In-memory storage
let books = [
  { 
    id: 1, 
    title: "1984", 
    author: "George Orwell", 
    year: 1949,
    genre: "Dystopian Fiction",
    pages: 328,
    createdAt: "2024-01-01T10:00:00Z",
    updatedAt: "2024-01-01T10:00:00Z"
  },
  { 
    id: 2, 
    title: "To Kill a Mockingbird", 
    author: "Harper Lee", 
    year: 1960,
    genre: "Fiction",
    pages: 376,
    createdAt: "2024-01-01T11:00:00Z",
    updatedAt: "2024-01-01T11:00:00Z"
  }
];

// Validation middleware for PUT
const validateUpdateBook = (req, res, next) => {
  const { title, author } = req.body;
  
  // PUT requires complete resource replacement, so all required fields needed
  if (!title || !author) {
    return res.status(400).json({
      success: false,
      message: 'PUT requires all required fields: title and author',
      note: 'Use PATCH for partial updates'
    });
  }
  
  // Data type validation
  if (typeof title !== 'string' || typeof author !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Title and author must be strings'
    });
  }
  
  next();
};

// PUT /books/:id - Replace entire book resource
app.put('/books/:id', validateUpdateBook, (req, res) => {
  const bookId = parseInt(req.params.id);
  const bookIndex = books.findIndex(b => b.id === bookId);
  
  if (bookIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Book not found'
    });
  }
  
  // Store original creation data
  const originalBook = books[bookIndex];
  
  // PUT replaces the entire resource (except id and createdAt)
  const updatedBook = {
    id: bookId, // Keep original ID
    title: req.body.title.trim(),
    author: req.body.author.trim(),
    year: req.body.year || null,
    genre: req.body.genre || null,
    pages: req.body.pages || null,
    isbn: req.body.isbn || null,
    createdAt: originalBook.createdAt, // Preserve creation time
    updatedAt: new Date().toISOString()
  };
  
  // Replace the entire book object
  books[bookIndex] = updatedBook;
  
  res.status(200).json({
    success: true,
    message: 'Book updated successfully',
    data: updatedBook,
    changes: {
      before: originalBook,
      after: updatedBook
    }
  });
});

// PUT /books/:id/details - Update specific details section
app.put('/books/:id/details', (req, res) => {
  const bookId = parseInt(req.params.id);
  const book = books.find(b => b.id === bookId);
  
  if (!book) {
    return res.status(404).json({
      success: false,
      message: 'Book not found'
    });
  }
  
  // Update only the details section
  const originalDetails = {
    year: book.year,
    genre: book.genre,
    pages: book.pages,
    isbn: book.isbn
  };
  
  // Replace details completely
  book.year = req.body.year || null;
  book.genre = req.body.genre || null;
  book.pages = req.body.pages || null;
  book.isbn = req.body.isbn || null;
  book.updatedAt = new Date().toISOString();
  
  res.status(200).json({
    success: true,
    message: 'Book details updated successfully',
    data: book,
    updatedFields: {
      before: originalDetails,
      after: {
        year: book.year,
        genre: book.genre,
        pages: book.pages,
        isbn: book.isbn
      }
    }
  });
});

// PATCH /books/:id - Partial update (for comparison)
app.patch('/books/:id', (req, res) => {
  const bookId = parseInt(req.params.id);
  const bookIndex = books.findIndex(b => b.id === bookId);
  
  if (bookIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Book not found'
    });
  }
  
  // PATCH allows partial updates - only update provided fields
  const updatedFields = {};
  const allowedFields = ['title', 'author', 'year', 'genre', 'pages', 'isbn'];
  
  allowedFields.forEach(field => {
    if (req.body.hasOwnProperty(field)) {
      books[bookIndex][field] = req.body[field];
      updatedFields[field] = req.body[field];
    }
  });
  
  books[bookIndex].updatedAt = new Date().toISOString();
  
  res.status(200).json({
    success: true,
    message: 'Book partially updated successfully',
    data: books[bookIndex],
    updatedFields: updatedFields
  });
});

// GET endpoint to view all books (for testing)
app.get('/books', (req, res) => {
  res.json({
    success: true,
    count: books.length,
    data: books
  });
});

// GET specific book
app.get('/books/:id', (req, res) => {
  const book = books.find(b => b.id === parseInt(req.params.id));
  if (!book) {
    return res.status(404).json({ success: false, message: 'Book not found' });
  }
  res.json({ success: true, data: book });
});

app.listen(3000, () => {
  console.log('PUT endpoints running on port 3000');
 
});