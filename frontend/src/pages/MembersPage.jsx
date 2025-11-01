import { useState, useContext } from "react";
import { Search, Plus, Edit, Trash2 } from "lucide-react";
import api from "../interceptor/ApiClient";
import React from 'react'
import { AuthContext } from '../context/AuthContext';

export default function MembersPage({ members, setMembers }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [memberForm, setMemberForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [errors, setErrors] = useState({});

  const { user } = useContext(AuthContext);
  const isAdmin = user?.role === 'admin';

  

  const openModal = (item = null) => {
    setEditItem(item);
    setMemberForm(item || { name: "", email: "", phone: "", password: "" });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditItem(null);
  };

  const saveMember = async () => {
    const validate = () => {
      const e = {};
      if (!memberForm.name || memberForm.name.trim().length < 2) e.name = 'Name is required (min 2 chars)';
      if (!memberForm.email || !/^\S+@\S+\.\S+$/.test(memberForm.email)) e.email = 'Valid email is required';
      if (memberForm.phone && !/^\+?[0-9\-\s]{6,20}$/.test(memberForm.phone)) e.phone = 'Enter a valid phone number';
      if (!editItem && (!memberForm.password || memberForm.password.length < 4)) e.password = 'Password must be at least 4 characters';
      setErrors(e);
      return Object.keys(e).length === 0;
    };

    try {
      if (!validate()) return;

      if (editItem) {
        // Update member
        const updated = await api.put(`/members/${editItem.id}`, memberForm);
        setMembers(members.map((m) => (m.id === editItem.id ? updated : m)));
      } else {
        // Add new member (admin provides password)
        const payload = { name: memberForm.name, email: memberForm.email, phone: memberForm.phone, password: memberForm.password };
        const newMember = await api.post("/members", payload);
        setMembers([...members, newMember]);
      }
      closeModal();
    } catch (err) {
      console.error("Error saving member:", err);
      alert(err.message || "Failed to save member");
    }
  };

  const deleteMember = async (id) => {
    if (!window.confirm("Are you sure you want to delete this member?")) return;
    try {
      await api.delete(`/members/${id}`);
      setMembers(members.filter((m) => m.id !== id));
    } catch (err) {
      console.error("Error deleting member:", err);
      alert(err.message || "Failed to delete member");
    }
  };

  

  const filteredMembers = members.filter(
    (m) =>
      m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.id.toString().includes(searchTerm)
  );

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search members..."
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
            <Plus className="w-5 h-5" /> Add Member
          </button>
        )}
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              {["ID", "Name", "Email", "Phone", "Join Date", "Actions"].map((h) => (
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
            {filteredMembers.map((m) => (
              <tr key={m.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                  #{m.id}
                </td>
                <td className="px-6 py-4 font-medium">{m.name}</td>
                <td className="px-6 py-4">{m.email}</td>
                <td className="px-6 py-4">{m.phone}</td>
                <td className="px-6 py-4">{m.join_date || m.joinDate || "-"}</td>
                <td className="px-6 py-4 flex gap-2">
                  {isAdmin && (
                    <>
                      <button onClick={() => openModal(m)} className="text-blue-600 hover:text-blue-800">
                        <Edit className="w-5 h-5" />
                      </button>
                      <button onClick={() => deleteMember(m.id)} className="text-red-600 hover:text-red-800">
                        <Trash2 className="w-5 h-5" />
                      </button>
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
            <h2 className="text-xl font-bold mb-4">
              {editItem ? "Edit Member" : "Add Member"}
            </h2>
            <div className="space-y-4">
              {['name', 'email', 'phone'].map((field) => (
                <div key={field}>
                  <label htmlFor={`member-${field}`} className="block text-sm font-medium text-gray-700 mb-1">
                    {field.charAt(0).toUpperCase() + field.slice(1)}
                  </label>
                  <input
                    id={`member-${field}`}
                    key={field}
                    type={field === 'email' ? 'email' : 'text'}
                    placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
                    value={memberForm[field]}
                    onChange={(e) =>
                      setMemberForm({ ...memberForm, [field]: e.target.value })
                    }
                    className="w-full px-4 py-2 border rounded-lg"
                    aria-invalid={errors[field] ? 'true' : 'false'}
                    aria-describedby={errors[field] ? `err-${field}` : undefined}
                  />
                  <p className="text-xs text-gray-500 mt-1">{field === 'phone' ? 'Optional — include country code if available' : field === 'email' ? 'Use a valid email address' : 'Full name of the member'}</p>
                  {errors[field] && <p id={`err-${field}`} className="text-sm text-red-600 mt-1">{errors[field]}</p>}
                </div>
              ))}
              {!editItem && (
                <div>
                  <label htmlFor="member-password" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                  <input
                    id="member-password"
                    type="password"
                    placeholder="Create a password for the member"
                    value={memberForm.password}
                    onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    aria-invalid={errors.password ? 'true' : 'false'}
                    aria-describedby={errors.password ? 'err-password' : undefined}
                  />
                  <p className="text-xs text-gray-500 mt-1">Temporary password for the member — they can change it later.</p>
                  {errors.password && <p id="err-password" className="text-sm text-red-600 mt-1">{errors.password}</p>}
                </div>
              )}
            </div>
            <div className="flex gap-2 mt-6">
              <button
                onClick={saveMember}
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
