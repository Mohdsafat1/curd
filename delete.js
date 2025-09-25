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
    status: "available",
    borrowedBy: null,
    createdAt: "2024-01-01T10:00:00Z"
  },
  { 
    id: 2, 
    title: "To Kill a Mockingbird", 
    author: "Harper Lee", 
    year: 1960,
    status: "borrowed",
    borrowedBy: "john@email.com",
    createdAt: "2024-01-01T11:00:00Z"
  },
  { 
    id: 3, 
    title: "Pride and Prejudice", 
    author: "Jane Austen", 
    year: 1813,
    status: "available",
    borrowedBy: null,
    createdAt: "2024-01-01T12:00:00Z"
  }
];

// Deleted books archive (for recovery purposes)
let deletedBooks = [];

// DELETE /books/:id - Delete a specific book
app.delete('/books/:id', (req, res) => {
  const bookId = parseInt(req.params.id);
  const bookIndex = books.findIndex(b => b.id === bookId);
  
  if (bookIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Book not found'
    });
  }
  
  // Check if book is currently borrowed
  const bookToDelete = books[bookIndex];
  if (bookToDelete.status === 'borrowed') {
    return res.status(409).json({
      success: false,
      message: 'Cannot delete book that is currently borrowed',
      bookDetails: {
        title: bookToDelete.title,
        borrowedBy: bookToDelete.borrowedBy,
        suggestion: 'Return the book before deleting'
      }
    });
  }
  
  // Remove book and add to archive
  const deletedBook = books.splice(bookIndex, 1)[0];
  deletedBook.deletedAt = new Date().toISOString();
  deletedBooks.push(deletedBook);
  
  res.status(200).json({
    success: true,
    message: 'Book deleted successfully',
    deletedBook: {
      id: deletedBook.id,
      title: deletedBook.title,
      author: deletedBook.author
    },
    note: 'Book archived for potential recovery'
  });
});

// DELETE /books - Delete multiple books (bulk delete)
app.delete('/books', (req, res) => {
  const { ids } = req.body;
  
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Array of book IDs is required',
      example: { ids: [1, 2, 3] }
    });
  }
  
  const deletedBooks = [];
  const notFound = [];
  const cannotDelete = [];
  
  ids.forEach(id => {
    const bookIndex = books.findIndex(b => b.id === parseInt(id));
    
    if (bookIndex === -1) {
      notFound.push(id);
      return;
    }
    
    const book = books[bookIndex];
    if (book.status === 'borrowed') {
      cannotDelete.push({
        id: book.id,
        title: book.title,
        borrowedBy: book.borrowedBy
      });
      return;
    }
    
    const deletedBook = books.splice(bookIndex, 1)[0];
    deletedBook.deletedAt = new Date().toISOString();
    deletedBooks.push(deletedBook);
  });
  
  res.status(200).json({
    success: true,
    message: `${deletedBooks.length} books deleted successfully`,
    results: {
      deleted: deletedBooks.length,
      notFound: notFound.length,
      cannotDelete: cannotDelete.length
    },
    details: {
      deletedBooks: deletedBooks.map(b => ({
        id: b.id,
        title: b.title
      })),
      notFoundIds: notFound,
      cannotDeleteBooks: cannotDelete
    }
  });
});

// DELETE /books/author/:authorName - Delete all books by author
app.delete('/books/author/:authorName', (req, res) => {
  const authorName = req.params.authorName.toLowerCase();
  const booksToDelete = books.filter(book => 
    book.author.toLowerCase().includes(authorName)
  );
  
  if (booksToDelete.length === 0) {
    return res.status(404).json({
      success: false,
      message: `No books found by author containing "${req.params.authorName}"`
    });
  }
  
  // Check for borrowed books
  const borrowedBooks = booksToDelete.filter(book => book.status === 'borrowed');
  if (borrowedBooks.length > 0) {
    return res.status(409).json({
      success: false,
      message: 'Cannot delete books that are currently borrowed',
      borrowedBooks: borrowedBooks.map(b => ({
        id: b.id,
        title: b.title,
        borrowedBy: b.borrowedBy
      }))
    });
  }
  
  // Delete all books by author
  const deletedBooks = [];
  books = books.filter(book => {
    if (book.author.toLowerCase().includes(authorName)) {
      book.deletedAt = new Date().toISOString();
      deletedBooks.push(book);
      return false;
    }
    return true;
  });
  
  res.status(200).json({
    success: true,
    message: `${deletedBooks.length} books by author "${req.params.authorName}" deleted successfully`,
    deletedBooks: deletedBooks.map(b => ({
      id: b.id,
      title: b.title,
      author: b.author
    }))
  });
});

// POST /books/:id/restore - Restore a deleted book
app.post('/books/:id/restore', (req, res) => {
  const bookId = parseInt(req.params.id);
  const deletedIndex = deletedBooks.findIndex(b => b.id === bookId);
  
  if (deletedIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Deleted book not found in archive'
    });
  }
  
  const restoredBook = deletedBooks.splice(deletedIndex, 1)[0];
  delete restoredBook.deletedAt;
  restoredBook.restoredAt = new Date().toISOString();
  
  books.push(restoredBook);
  
  res.status(200).json({
    success: true,
    message: 'Book restored successfully',
    data: restoredBook
  });
});

// GET endpoints for testing
app.get('/books', (req, res) => {
  res.json({
    success: true,
    count: books.length,
    data: books
  });
});

app.get('/books/deleted', (req, res) => {
  res.json({
    success: true,
    count: deletedBooks.length,
    data: deletedBooks
  });
});

// Error handling
app.use((err, req, res, next) => {
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: err.message
  });
});

app.listen(3000, () => {
  console.log('DELETE endpoints running on port 3000');
  
});