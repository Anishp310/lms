import React, { useState, useEffect, useContext } from 'react';
import LoginPage from './components/LoginPage';
import Header from './components/Header';
import Navigation from './components/Navigation';
import BooksPage from './pages/BooksPage';
import { AuthContext } from './context/AuthContext';
import api from './interceptor/ApiClient';
import MembersPage from './pages/MembersPage';
import IssuesPage from './pages/IssuesPage';

export default function LibraryManagementSystem() {
  const { user, isAuthenticated, logout } = useContext(AuthContext);
  const [books, setBooks] = useState([]);
  const [members, setMembers] = useState([]);
  const [issues, setIssues] = useState([]);
  const [activeTab, setActiveTab] = useState('books');

  useEffect(() => {
    if (isAuthenticated) {
      fetchBooks();
      fetchMembers();
      fetchIssues();
    }
  }, [isAuthenticated]);

  const fetchBooks = async () => {
    try {
      const data = await api.get('/books');
      setBooks(data);
    } catch (err) {
      console.error('Error fetching books:', err);
    }
  };

  const fetchMembers = async () => {
    try {
      const data = await api.get('/members');
      setMembers(data);
    } catch (err) {
      console.error('Error fetching members:', err);
    }
  };

  const fetchIssues = async () => {
    try {
      const data = await api.get('/issues');
      setIssues(data);
    } catch (err) {
      console.error('Error fetching issues:', err);
    }
  };

  if (!isAuthenticated) return <LoginPage />;

  return (
    <div className="min-h-screen">
      <Header user={user} onLogout={logout} />
      <Navigation activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="app-container py-8">
        <div className="bg-transparent">
          {activeTab === 'books' && <BooksPage books={books} setBooks={setBooks} issues={issues} setIssues={setIssues} />}
          {activeTab === 'members' && <MembersPage members={members} setMembers={setMembers} />}
          {activeTab === 'issues' && (
            <IssuesPage
              issues={issues}
              setIssues={setIssues}
              books={books}
              setBooks={setBooks}
              members={members}
            />
          )}
        </div>
      </main>
    </div>
  );
}
