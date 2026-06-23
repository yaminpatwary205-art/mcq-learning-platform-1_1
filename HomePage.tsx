'use client'

import { useState, useEffect } from 'react'
import { getAllBooks } from '@/app/actions/books'
import { getChaptersByBook } from '@/app/actions/chapters'
import BookDetail from './BookDetail'

interface Book {
  id: number
  name: string
  gradient: string
}

interface Chapter {
  id: number
  book_id: number
  name: string
}

export default function HomePage() {
  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedBook, setSelectedBook] = useState<Book | null>(null)
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [loadingChapters, setLoadingChapters] = useState(false)

  useEffect(() => {
    loadBooks()
  }, [])

  const loadBooks = async () => {
    try {
      setLoading(true)
      const data = await getAllBooks()
      setBooks(data)
    } catch (error) {
      console.error('Error loading books:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleBookClick = async (book: Book) => {
    try {
      setLoadingChapters(true)
      setSelectedBook(book)
      const chapterData = await getChaptersByBook(book.id)
      setChapters(chapterData)
    } catch (error) {
      console.error('Error loading chapters:', error)
    } finally {
      setLoadingChapters(false)
    }
  }

  if (selectedBook) {
    return (
      <BookDetail
        book={selectedBook}
        chapters={chapters}
        onBack={() => {
          setSelectedBook(null)
          setChapters([])
        }}
      />
    )
  }

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-7xl mx-auto px-4 py-12">
        {/* Title */}
        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 text-balance">
            MCQ Learning Platform
          </h1>
          <p className="text-lg text-gray-400">
            আপনার পড়ার জন্য সমস্ত বই এখানে উপলব্ধ। নিচে থেকে কোন বই নির্বাচন করুন শুরু করতে।
          </p>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
          </div>
        ) : books.length === 0 ? (
          <div className="bg-gray-900 rounded-2xl shadow-lg p-12 text-center border border-gray-800">
            <svg className="w-16 h-16 mx-auto text-gray-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M12 6.253v13m0-13C6.5 6.253 2 10.753 2 16.5S6.5 26.753 12 26.753s10-4.5 10-10.253S17.5 6.253 12 6.253z"
              />
            </svg>
            <h2 className="text-2xl font-bold text-white mb-2">কোন বই নেই</h2>
            <p className="text-gray-400">Admin Panel থেকে বই যুক্ত করুন শুরু করতে।</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {books.map(book => (
              <button
                key={book.id}
                onClick={() => handleBookClick(book)}
                className={`bg-gradient-to-br ${book.gradient} rounded-2xl shadow-lg hover:shadow-2xl transform hover:scale-105 transition-all duration-300 p-8 text-white group cursor-pointer`}
              >
                <div className="text-center">
                  <div className="text-5xl mb-4 group-hover:scale-110 transition-transform">
                    📚
                  </div>
                  <h2 className="text-2xl font-bold mb-2 text-white text-balance">{book.name}</h2>
                  <p className="text-white text-sm opacity-90">Click to explore chapters</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
