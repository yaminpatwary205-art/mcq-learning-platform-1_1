'use client'

import { useState } from 'react'
import AdminPanel from './AdminPanel'

export default function Header() {
  const [showAdminPanel, setShowAdminPanel] = useState(false)
  const [passwordPrompt, setPasswordPrompt] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const ADMIN_PASSWORD = 'Yamin#2026@Mcq$Secure!পাটোয়ারী*'

  const handleAdminClick = () => {
    setPasswordPrompt(true)
    setPassword('')
    setError('')
  }

  const handlePasswordSubmit = () => {
    if (password === ADMIN_PASSWORD) {
      setShowAdminPanel(true)
      setPasswordPrompt(false)
      setPassword('')
      setError('')
    } else {
      setError('পাসওয়ার্ড ভুল!')
      setPassword('')
    }
  }

  return (
    <>
      <header className="bg-black shadow-md border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          {/* Left: Profile */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-lg">ই</span>
            </div>
            <span className="text-white font-semibold">ইয়ামিন পাটোয়ারী</span>
          </div>

          {/* Right: Admin Panel Button */}
          <button
            onClick={handleAdminClick}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-lg hover:shadow-lg transition-all duration-200 font-medium"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
              />
            </svg>
            Admin Panel
          </button>
        </div>
      </header>

      {/* Password Prompt Modal */}
      {passwordPrompt && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-2xl shadow-2xl p-8 max-w-sm w-full border border-gray-800">
            <h2 className="text-2xl font-bold text-white mb-2">Admin Panel</h2>
            <p className="text-gray-400 mb-6">এই এলাকায় প্রবেশের জন্য পাসওয়ার্ড প্রয়োজন</p>

            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setError('')
              }}
              onKeyPress={(e) => e.key === 'Enter' && handlePasswordSubmit()}
              placeholder="পাসওয়ার্ড লিখুন"
              className="w-full px-4 py-3 border-2 border-gray-700 rounded-lg bg-gray-800 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 mb-4"
              autoFocus
            />

            {error && <p className="text-red-500 font-semibold mb-4 text-center">{error}</p>}

            <div className="flex gap-3">
              <button
                onClick={() => setPasswordPrompt(false)}
                className="flex-1 px-4 py-2 border-2 border-gray-700 text-gray-300 rounded-lg hover:bg-gray-800 hover:border-gray-600 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handlePasswordSubmit}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-lg hover:shadow-lg transition-all duration-200 font-medium"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Panel */}
      {showAdminPanel && <AdminPanel onBack={() => setShowAdminPanel(false)} />}
    </>
  )
}
