export const mockApi = {
  books: [
    { id: 1, title: "Book 1", author: "Author 1", isbn: "123", quantity: 10, available: 10 },
    // ...more books
  ],
  members: [
    { id: 1, name: "John Doe", email: "john@example.com", phone: "1234567890" },
    // ...more members
  ],
  issues: [
    { id: 1, bookId: 1, memberId: 1, issueDate: "2025-10-29", dueDate: "2025-11-05", returnDate: null, status: "issued" }
    // ...more issues
  ]
};
