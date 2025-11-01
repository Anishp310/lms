import { BookOpen, Users, BookMarked } from "lucide-react";
import React from 'react'

export default function Navigation({ activeTab, setActiveTab }) {
  const tabs = [
    { id: "books", label: "Books", icon: BookOpen },
    { id: "members", label: "Members", icon: Users },
    { id: "issues", label: "Issues", icon: BookMarked },
  ];

  return (
    <nav className="bg-white">
      <div className="app-container">
        <div className="flex gap-3 overflow-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              aria-pressed={activeTab === t.id}
              className={`nav-button flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium ${
                activeTab === t.id
                  ? 'bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 shadow-sm'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <t.icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
