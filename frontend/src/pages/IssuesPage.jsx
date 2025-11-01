import { useState, useContext } from "react";
import { Plus, Check } from "lucide-react";
import api from "../interceptor/ApiClient";
import React from 'react'
import { AuthContext } from '../context/AuthContext';

export default function IssuesPage({ issues, setIssues, books, setBooks, members }) {
  const { user } = useContext(AuthContext);
  const isAdmin = user?.role === 'admin';
  const [showModal, setShowModal] = useState(false);
  const [issueForm, setIssueForm] = useState({ bookId: "", memberId: "", dueDate: "" });
  const [errors, setErrors] = useState({});

  const openModal = () => {
    setIssueForm({ bookId: "", memberId: "", dueDate: "" });
    setErrors({});
    setShowModal(true);
  };

  const closeModal = () => setShowModal(false);

  const issueBook = async () => {
    const validate = () => {
      const e = {};
      if (!issueForm.bookId) e.bookId = 'Please select a book';
      if (!issueForm.memberId) e.memberId = 'Please select a member';
      if (!issueForm.dueDate) e.dueDate = 'Please select a due date';
      else {
        const chosen = new Date(issueForm.dueDate);
        const today = new Date();
        today.setHours(0,0,0,0);
        if (chosen < today) e.dueDate = 'Due date cannot be in the past';
      }
      setErrors(e);
      return Object.keys(e).length === 0;
    };

    const book = books.find((b) => b.id === parseInt(issueForm.bookId));
    if (!validate()) return;
    if (!book || book.available === 0) {
      setErrors((prev) => ({ ...prev, bookId: 'Selected book is not available' }));
      return;
    }

    try {
      const payload = {
        book_id: parseInt(issueForm.bookId),
        member_id: parseInt(issueForm.memberId),
        due_date: issueForm.dueDate,
      };

      const newIssue = await api.post("/issues", payload);

      // Update local issues state
      setIssues([...issues, newIssue]);

      // Update book availability locally (backend already decrements available)
      const updatedBook = { ...book, available: book.available - 1 };
      setBooks(books.map((b) => (b.id === book.id ? updatedBook : b)));

      closeModal();
    } catch (err) {
      console.error("Error issuing book:", err);
      alert(err.message || "Failed to issue book");
    }
  };

  const returnBook = async (issueId) => {
    const issue = issues.find((i) => i.id === issueId);
    if (!issue) return;

    try {
      // Call return endpoint
      const updatedIssue = await api.put(`/issues/${issueId}/return`);

      setIssues(issues.map((i) => (i.id === issueId ? updatedIssue : i)));

      // Update book availability locally (backend already increments available)
      const book = books.find((b) => b.id === issue.book_id || b.id === issue.bookId || b.id === issue.bookId);
      if (book) {
        const updatedBook = { ...book, available: book.available + 1 };
        setBooks(books.map((b) => (b.id === book.id ? updatedBook : b)));
      }
    } catch (err) {
      console.error("Error returning book:", err);
      alert(err.message || "Failed to return book");
    }
  };

  const approveIssue = async (issueId) => {
    try {
      const updated = await api.put(`/issues/${issueId}/approve`);
      // Update local issues list
      setIssues(issues.map((i) => (i.id === issueId ? updated : i)));
      // Decrement book locally
      const book = books.find((b) => b.id === (updated.book_id || updated.bookId));
      if (book) {
        setBooks(books.map((b) => (b.id === book.id ? { ...b, available: Math.max(0, b.available - 1) } : b)));
      }
    } catch (err) {
      console.error('Error approving issue:', err);
      alert(err.message || 'Failed to approve issue');
    }
  };

  const rejectIssue = async (issueId) => {
    if (!window.confirm('Reject this request?')) return;
    try {
      const res = await api.put(`/issues/${issueId}/reject`);
      // server deletes the request; remove it from local state
      setIssues(issues.filter((i) => i.id !== issueId));
      alert(res.message || 'Request rejected');
    } catch (err) {
      console.error('Error rejecting issue:', err);
      alert(err.message || 'Failed to reject request');
    }
  };

  const getBookTitle = (bookId) => books.find((b) => b.id === bookId || b.id === bookId)?.title || "Unknown";
  const getMemberInfo = (memberId) => {
    const m = members.find((m) => m.id === memberId || m.id === memberId);
    return m ? `${m.name} (ID:${m.id})` : "Unknown";
  };

  const isOverdue = (dueDate, status) =>
    status !== "returned" && new Date(dueDate) < new Date();

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Book Issues</h2>
        {isAdmin && (
          <button
            onClick={openModal}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            <Plus className="w-5 h-5" /> Issue Book
          </button>
        )}
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              {["Book", "Member", "Issue Date", "Due Date", "Status", "Actions"].map((h) => (
                <th
                  key={h}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {issues.map((issue) => (
              <tr key={issue.id} className="hover:bg-gray-50">
                <td className="px-6 py-4">{getBookTitle(issue.book_id || issue.bookId)}</td>
                <td className="px-6 py-4">{getMemberInfo(issue.member_id || issue.memberId)}</td>
                <td className="px-6 py-4">{issue.issue_date || issue.issueDate}</td>
                <td className={`px-6 py-4 ${isOverdue(issue.due_date || issue.dueDate, issue.status) ? "text-red-600 font-semibold" : ""}`}>
                  {issue.due_date || issue.dueDate}
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-full text-sm ${
                    issue.status === "returned"
                      ? "bg-green-100 text-green-800"
                      : isOverdue(issue.due_date || issue.dueDate, issue.status)
                      ? "bg-red-100 text-red-800"
                      : "bg-yellow-100 text-yellow-800"
                  }`}>
                    {issue.status === "returned"
                      ? "Returned"
                      : isOverdue(issue.due_date || issue.dueDate, issue.status)
                      ? "Overdue"
                      : "Issued"}
                  </span>
                </td>
                <td className="px-6 py-4 flex items-center gap-2">
                  {issue.status === "issued" && (isAdmin || issue.member_id === user?.id || issue.memberId === user?.id) && (
                    <button
                      onClick={() => returnBook(issue.id)}
                      className="flex items-center gap-1 text-green-600 hover:text-green-800"
                    >
                      <Check className="w-5 h-5" /> Return
                    </button>
                  )}
                  {issue.status === 'requested' && isAdmin && (
                    <>
                      <button onClick={() => approveIssue(issue.id)} className="bg-blue-600 text-white px-3 py-1 rounded-md hover:bg-blue-700">Approve</button>
                      <button onClick={() => rejectIssue(issue.id)} className="bg-gray-200 text-gray-700 px-3 py-1 rounded-md">Reject</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Issue Book</h2>
            <div className="space-y-4">
              <div>
                <label htmlFor="issue-book" className="block text-sm font-medium text-gray-700 mb-1">Book</label>
                <select
                  id="issue-book"
                  value={issueForm.bookId}
                  onChange={(e) => setIssueForm({ ...issueForm, bookId: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg"
                  aria-invalid={errors.bookId ? 'true' : 'false'}
                  aria-describedby={errors.bookId ? 'err-bookId' : undefined}
                >
                  <option value="">Select Book</option>
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} ({b.available} available)
                    </option>
                  ))}
                </select>
                {errors.bookId && <p id="err-bookId" className="text-sm text-red-600 mt-1">{errors.bookId}</p>}
              </div>
              <div>
                <label htmlFor="issue-member" className="block text-sm font-medium text-gray-700 mb-1">Member</label>
                <select
                  id="issue-member"
                  value={issueForm.memberId}
                  onChange={(e) => setIssueForm({ ...issueForm, memberId: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg"
                  aria-invalid={errors.memberId ? 'true' : 'false'}
                  aria-describedby={errors.memberId ? 'err-memberId' : undefined}
                >
                  <option value="">Select Member</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (ID:{m.id})
                    </option>
                  ))}
                </select>
                {errors.memberId && <p id="err-memberId" className="text-sm text-red-600 mt-1">{errors.memberId}</p>}
              </div>
              <div>
                <label htmlFor="issue-due" className="block text-sm font-medium text-gray-700 mb-1">Due date</label>
                <input
                  id="issue-due"
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={issueForm.dueDate}
                  onChange={(e) => setIssueForm({ ...issueForm, dueDate: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg"
                  aria-invalid={errors.dueDate ? 'true' : 'false'}
                  aria-describedby={errors.dueDate ? 'err-dueDate' : undefined}
                />
                <p className="text-xs text-gray-500 mt-1">Select the due date for returning the book</p>
                {errors.dueDate && <p id="err-dueDate" className="text-sm text-red-600 mt-1">{errors.dueDate}</p>}
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <button
                onClick={issueBook}
                className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700"
              >
                Issue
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
