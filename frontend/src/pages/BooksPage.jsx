import { useState, useContext } from "react";
import { Search, Plus, Edit, Trash2 } from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import api from "../interceptor/ApiClient";
import React from 'react'

export default function BooksPage({ books, setBooks, issues, setIssues }) {
  const { user } = useContext(AuthContext);
  const isAdmin = user?.role === "admin";

  const [searchTerm, setSearchTerm] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [bookForm, setBookForm] = useState({
    title: "",
    author: "",
    isbn: "",
    quantity: 0,
  });
  const [errors, setErrors] = useState({});

  const openModal = (item = null) => {
    setEditItem(item);
    setBookForm(item || { title: "", author: "", isbn: "", quantity: 0 });
    setErrors({});
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditItem(null);
  };

  const saveBook = async () => {
    const validate = () => {
      const e = {};
      if (!bookForm.title || bookForm.title.trim().length < 2) e.title = 'Title is required (min 2 chars)';
      if (!bookForm.author || bookForm.author.trim().length < 2) e.author = 'Author is required (min 2 chars)';
      if (!bookForm.isbn || bookForm.isbn.trim().length < 3) e.isbn = 'ISBN is required';
      if (bookForm.quantity == null || isNaN(bookForm.quantity) || parseInt(bookForm.quantity) < 0) e.quantity = 'Quantity must be 0 or greater';
      setErrors(e);
      return Object.keys(e).length === 0;
    };

    try {
      if (!validate()) return;

      if (editItem) {
        const updated = await api.put(`/books/${editItem.id}`, {
          ...bookForm,
          available: bookForm.quantity,
        });
        setBooks(books.map((b) => (b.id === editItem.id ? updated : b)));
      } else {
        const newBook = await api.post("/books", {
          ...bookForm,
          available: bookForm.quantity,
        });
        setBooks([...books, newBook]);
      }
      closeModal();
    } catch (err) {
      console.error("Error saving book:", err);
      alert(err.message || "Failed to save book");
    }
  };

  const deleteBook = async (id) => {
    if (!window.confirm("Are you sure you want to delete this book?")) return;
    try {
      await api.delete(`/books/${id}`);
      setBooks(books.filter((b) => b.id !== id));
    } catch (err) {
      console.error("Error deleting book:", err);
      alert(err.message || "Failed to delete book");
    }
  };

  const requestBook = async (book) => {
    if (book.available <= 0) return alert('Book not available');
    // prevent duplicate requests from same member
    const alreadyRequested = issues?.some(
      (i) => (i.book_id || i.bookId) === book.id && (i.member_id || i.memberId) === user?.id && i.status === 'requested'
    );
    if (alreadyRequested) return alert('You have already requested this book and are waiting for admin approval');
    try {
      // create a request; admin will approve
      const res = await api.post('/issues', {
        book_id: book.id,
        member_id: user?.id,
        due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      });
      // Append request locally (status will be 'requested')
      setIssues((prev) => (prev ? [...prev, res] : [res]));
      alert(res.message || 'Request submitted — waiting for admin approval');
    } catch (err) {
      console.error('Error requesting book:', err);
      alert(err.message || 'Failed to request book');
    }
  };

  const filteredBooks = books.filter(
    (b) =>
      b.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.author.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      {/* Search & Add */}
      <div className="flex justify-between items-center mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search books..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {isAdmin && (
          <button
            onClick={() => openModal()}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            <Plus className="w-5 h-5" /> Add Book
          </button>
        )}
      </div>

      {/* Books Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              {["Title", "Author", "ISBN", "Quantity", "Available", "Actions"].map(
                (h) => (
                  <th
                    key={h}
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase"
                  >
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredBooks.map((book) => (
              <tr key={book.id} className="hover:bg-gray-50">
                <td className="px-6 py-4">{book.title}</td>
                <td className="px-6 py-4">{book.author}</td>
                <td className="px-6 py-4 text-gray-500">{book.isbn}</td>
                <td className="px-6 py-4">{book.quantity}</td>
                <td className="px-6 py-4">{book.available}</td>
                <td className="px-6 py-4 flex gap-2">
                  {isAdmin && (
                    <>
                      <button
                        onClick={() => openModal(book)}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <Edit className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => deleteBook(book.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </>
                  )}
                    {!isAdmin && (
                      (() => {
                        const requested = issues?.some(
                          (i) => (i.book_id || i.bookId) === book.id && (i.member_id || i.memberId) === user?.id && i.status === 'requested'
                        );
                        if (requested) {
                          return (
                            <button className="bg-yellow-500 text-white px-3 py-1 rounded-md cursor-not-allowed" disabled>
                              Requested
                            </button>
                          );
                        }
                        if (book.available > 0) {
                          return (
                            <button
                              onClick={() => requestBook(book)}
                              className="bg-green-600 text-white px-3 py-1 rounded-md hover:bg-green-700"
                            >
                              Request
                            </button>
                          );
                        }
                        return (
                          <button className="bg-gray-300 text-gray-700 px-3 py-1 rounded-md cursor-not-allowed" disabled>
                            Unavailable
                          </button>
                        );
                      })()
                    )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">{editItem ? "Edit Book" : "Add Book"}</h2>
            <div className="space-y-4">
              {['title', 'author', 'isbn'].map((field) => (
                <div key={field} className="">
                  <label htmlFor={`book-${field}`} className="block text-sm font-medium text-gray-700 mb-1">
                    {field.charAt(0).toUpperCase() + field.slice(1)}
                  </label>
                  <input
                    id={`book-${field}`}
                    key={field}
                    type="text"
                    placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
                    value={bookForm[field]}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, [field]: e.target.value })
                    }
                    className="w-full px-4 py-2 border rounded-lg"
                    aria-invalid={errors[field] ? 'true' : 'false'}
                    aria-describedby={errors[field] ? `err-${field}` : undefined}
                  />
                  <p className="text-xs text-gray-500 mt-1">{field === 'isbn' ? 'Unique identifier for the book (ISBN)' : field === 'title' ? 'Book title' : 'Author name'}</p>
                  {errors[field] && <p id={`err-${field}`} className="text-sm text-red-600 mt-1">{errors[field]}</p>}
                </div>
              ))}
              <div>
                <label htmlFor="book-quantity" className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                <input
                  id="book-quantity"
                  type="number"
                  min="0"
                  placeholder="Quantity"
                  value={bookForm.quantity}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, quantity: parseInt(e.target.value) || 0 })
                  }
                  className="w-full px-4 py-2 border rounded-lg"
                  aria-invalid={errors.quantity ? 'true' : 'false'}
                  aria-describedby={errors.quantity ? 'err-quantity' : undefined}
                />
                <p className="text-xs text-gray-500 mt-1">Number of copies available in the library</p>
                {errors.quantity && <p id="err-quantity" className="text-sm text-red-600 mt-1">{errors.quantity}</p>}
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <button
                onClick={saveBook}
                className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700"
              >
                Save
              </button>
              <button
                onClick={closeModal}
                className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
