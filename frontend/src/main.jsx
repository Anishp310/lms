import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import LibraryManagementSystem from './LibraryManagementSystem'
import React from 'react'
import { AuthProvider } from './context/AuthContext'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <LibraryManagementSystem />
    </AuthProvider>
  </StrictMode>,
)
