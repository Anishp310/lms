import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../interceptor/ApiClient';

export default function LoginPage() {
  const { login } = useContext(AuthContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    // simple client-side validation
    const fe = {};
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) fe.email = 'Please enter a valid email';
    if (!password || password.length < 4) fe.password = 'Password must be at least 4 characters';
    if (Object.keys(fe).length) { setFieldErrors(fe); return; }
    try {
      const res = await api.post('/auth/login', { email, password });
      login(res.user, res.token);
    } catch (err) {
      setError(err.message || 'Login failed');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-transparent">
      <form className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md" onSubmit={handleSubmit}>
        <div className="flex flex-col items-center mb-6">
          <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-2xl font-bold mb-3">L</div>
          <h2 className="text-2xl font-semibold">Welcome back</h2>
          <p className="text-sm text-gray-500">Sign in to manage the library</p>
        </div>

        {error && <p className="text-red-500 mb-4 text-center">{error}</p>}

        <div className="space-y-4">
            <div className="mb-4">
              <label htmlFor="login-email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                id="login-email"
                type="email"
                placeholder="Email"
                className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                aria-invalid={fieldErrors.email ? 'true' : 'false'}
                aria-describedby={fieldErrors.email ? 'err-login-email' : undefined}
              />
              {fieldErrors.email && <p id="err-login-email" className="text-sm text-red-600 mt-1">{fieldErrors.email}</p>}
            </div>

            <div className="mb-4">
              <label htmlFor="login-password" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input
                id="login-password"
                type="password"
                placeholder="Password"
                className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                aria-invalid={fieldErrors.password ? 'true' : 'false'}
                aria-describedby={fieldErrors.password ? 'err-login-password' : undefined}
              />
              {fieldErrors.password && <p id="err-login-password" className="text-sm text-red-600 mt-1">{fieldErrors.password}</p>}
            </div>
        </div>

        <button type="submit" className="w-full mt-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 rounded-lg shadow-md hover:from-blue-700 hover:to-indigo-700 transition">
          Sign in
        </button>

        <div className="text-center text-sm text-gray-500 mt-4">
          Don't have an account? <span className="text-blue-600">Contact admin</span>
        </div>
      </form>
    </div>
  );
}
