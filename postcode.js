const express = require('express');
const app = express();

// Middleware to parse JSON
app.use(express.json());

// In-memory storage
let books = [
  { id: 1, title: "1984", author: "George Orwell", year: 1949 },
  { id: 2, title: "To Kill a Mockingbird", author: "Harper Lee", year: 1960 }
];

// Helper function to generate next ID
const getNextId = () => {
  return books.length > 0 ? Math.max(...books.map(b => b.id)) + 1 : 1;
};

// Validation middleware
const validateBook = (req, res, next) => {
  const { title, author } = req.body;
  
  // Required field validation
  if (!title || !author) {
    return res.status(400).json({
      success: false,
      message: 'Title and author are required fields',
      requiredFields: ['title', 'author']
    });
  }
  
  // Data type validation
  if (typeof title !== 'string' || typeof author !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Title and author must be strings'
    });
  }
  
  // Check for duplicate titles
  const existingBook = books.find(b => 
    b.title.toLowerCase() === title.toLowerCase()
  );
  
  if (existingBook) {
    return res.status(409).json({
      success: false,
      message: 'Book with this title already exists',
      existingBook: existingBook
    });
  }
  
  next();
};

// POST /books - Create a new book
app.post('/books', validateBook, (req, res) => {
  const { title, author, year, genre, pages } = req.body;
  
  const newBook = {
    id: getNextId(),
    title: title.trim(),
    author: author.trim(),
    year: year || null,
    genre: genre || null,
    pages: pages || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  books.push(newBook);
  
  res.status(201).json({
    success: true,
    message: 'Book created successfully',
    data: newBook
  });
});

// POST /books/bulk - Create multiple books at once
app.post('/books/bulk', (req, res) => {
  const { books: newBooks } = req.body;
  
  if (!Array.isArray(newBooks) || newBooks.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Books array is required and must not be empty'
    });
  }
  
  const createdBooks = [];
  const errors = [];
  
  newBooks.forEach((bookData, index) => {
    const { title, author } = bookData;
    
    if (!title || !author) {
      errors.push({
        index,
        message: 'Title and author are required',
        data: bookData
      });
      return;
    }
    
    const newBook = {
      id: getNextId(),
      title: title.trim(),
      author: author.trim(),
      year: bookData.year || null,
      createdAt: new Date().toISOString()
    };
    
    books.push(newBook);
    createdBooks.push(newBook);
  });
  
  res.status(201).json({
    success: true,
    message: `${createdBooks.length} books created successfully`,
    created: createdBooks.length,
    errors: errors.length,
    data: createdBooks,
    errorDetails: errors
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

app.listen(3000, () => {
  console.log('POST endpoints running on port 3000');
 
});