'use client'

import { useState, useEffect } from 'react'
import { getAllBooks, addBook, deleteBook } from '@/app/actions/books'
import { getChaptersByBook, addChapter, deleteChapter } from '@/app/actions/chapters'
import { getMCQsByChapter, uploadMCQs, deleteMCQ } from '@/app/actions/mcqs'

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

interface MCQ {
  id: number
  chapter_id: number
  question_number: number
  question: string
  correct_option: string
}

export default function AdminPanel({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState('add-book')
  const [books, setBooks] = useState<Book[]>([])
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [mcqs, setMcqs] = useState<MCQ[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Form states
  const [bookName, setBookName] = useState('')
  const [selectedBook, setSelectedBook] = useState<number | null>(null)
  const [chapterName, setChapterName] = useState('')
  const [selectedChapter, setSelectedChapter] = useState<number | null>(null)
  const [mcqText, setMcqText] = useState('')
  const [mcqPreview, setMcqPreview] = useState<any[]>([])
  const [previewError, setPreviewError] = useState('')
  const [showFormatHelp, setShowFormatHelp] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<{
    type: string
    id: number
    name: string
  } | null>(null)

  // Load initial data
  useEffect(() => {
    loadBooks()
  }, [])

  const loadBooks = async () => {
    try {
      setLoading(true)
      const data = await getAllBooks()
      setBooks(data)
    } catch (err) {
      setError('বই লোড করতে ব্যর্থ')
    } finally {
      setLoading(false)
    }
  }

  const loadChapters = async (bookId: number) => {
    try {
      const data = await getChaptersByBook(bookId)
      setChapters(data)
      setMcqs([])
    } catch (err) {
      setError('অধ্যায় লোড করতে ব্যর্থ')
    }
  }

  const loadMCQs = async (chapterId: number) => {
    try {
      const data = await getMCQsByChapter(chapterId)
      setMcqs(data)
    } catch (err) {
      setError('MCQ লোড করতে ব্যর্থ')
    }
  }

  // Add Book
  const handleAddBook = async () => {
    if (!bookName.trim()) {
      setError('বইয়ের নাম দিন')
      return
    }
    try {
      await addBook(bookName)
      setBookName('')
      loadBooks()
      setError('')
    } catch (err: any) {
      setError(err.message || 'বই যুক্ত করতে ব্যর্থ')
    }
  }

  // Add Chapter
  const handleAddChapter = async () => {
    if (!selectedBook) {
      setError('বই নির্বাচন করুন')
      return
    }
    if (!chapterName.trim()) {
      setError('অধ্যায়ের নাম দিন')
      return
    }
    try {
      await addChapter(selectedBook, chapterName)
      setChapterName('')
      loadChapters(selectedBook)
      setError('')
    } catch (err: any) {
      setError(err.message || 'অধ্যায় যুক্ত করতে ব্যর্থ')
    }
  }

  // Generate MCQ Preview - uses same logic as server parser
  const generateMCQPreview = (text: string) => {
    try {
      const previews: any[] = []

      // Split by empty lines to get question blocks
      const blocks = text.split(/\n\s*\n/).filter(b => b.trim())

      for (const block of blocks) {
        const lines = block.split('\n').map(l => l.trim()).filter(l => l.length > 0)

        if (lines.length < 5) continue

        // First line must be question (starts with any digit type)
        if (!/^[\d०-९a-zA-Z0-9]+[\.\)\-\s]/.test(lines[0])) continue

        // Extract question text
        const qMatch = lines[0].match(/^[\d०-९a-zA-Z0-9]+[\.\)\-\s]*(.+)$/)
        if (!qMatch) continue

        const question = qMatch[1].substring(0, 60) + (qMatch[1].length > 60 ? '...' : '')

        // Parse options and explanation
        const options: {[k: string]: boolean} = {}
        let correctOption = ''
        let hasExplanation = false

        for (let i = 1; i < lines.length; i++) {
          const line = lines[i]

          // Option line: Bengali ক-ঘ OR English A-D
          const bengaliOptMatch = line.match(/^([ক-ঘ])[)\.\s\:]+(.+)$/i)
          const englishOptMatch = line.match(/^([A-D])[)\.\s\:]+(.+)$/i)

          if (bengaliOptMatch) {
            const optChar = bengaliOptMatch[1]
            const optContent = bengaliOptMatch[2].trim()

            // Check for correct marker
            const isCorrect = /[✓✔✅]|টিক|Correct/i.test(optContent)

            const key = optChar === 'ক' ? 'a' : optChar === 'খ' ? 'b' : optChar === 'গ' ? 'c' : 'd'
            options[key] = isCorrect

            if (isCorrect) {
              correctOption = key
            }
          } else if (englishOptMatch) {
            const optChar = englishOptMatch[1].toUpperCase()
            const optContent = englishOptMatch[2].trim()

            // Check for correct marker
            const isCorrect = /[✓✔✅]|টিক|Correct/i.test(optContent)

            const key = optChar === 'A' ? 'a' : optChar === 'B' ? 'b' : optChar === 'C' ? 'c' : 'd'
            options[key] = isCorrect

            if (isCorrect) {
              correctOption = key
            }
          }
          // Explanation line
          else if (/^ব্যাখ্যা|^Explanation/i.test(line)) {
            hasExplanation = true
          }
        }

        // Validate: all 4 options, has correct answer, has explanation
        const hasAllOptions = options.a !== undefined && options.b !== undefined && options.c !== undefined && options.d !== undefined

        if (hasAllOptions && correctOption && hasExplanation) {
          previews.push({
            question,
            correct: correctOption.toUpperCase(),
          })
        }
      }

      setMcqPreview(previews)
      setPreviewError(previews.length === 0 ? 'কোনো MCQ সনাক্ত করা যায়নি। প্রতিটি প্রশ্নে ৪টি অপশন (একটিতে ✓) এবং ব্যাখ্যা থাকতে হবে।' : '')
    } catch (err: any) {
      setPreviewError(err.message || 'প্রিভিউ জেনারেট করতে ব্যর্থ')
      setMcqPreview([])
    }
  }

  // Upload MCQs
  const handleUploadMCQs = async () => {
    if (!selectedChapter) {
      setError('অধ্যায় নির্বাচন করুন')
      return
    }
    if (!mcqText.trim()) {
      setError('MCQ টেক্সট দিন')
      return
    }
    try {
      const result = await uploadMCQs(selectedChapter, mcqText)
      setMcqText('')
      setMcqPreview([])
      setPreviewError('')
      loadMCQs(selectedChapter)
      setError('')
    } catch (err: any) {
      setError(err.message || 'MCQ আপলোড করতে ব্যর্থ')
    }
  }

  // Delete MCQ
  const handleDeleteMCQ = async (mcqId: number) => {
    try {
      await deleteMCQ(mcqId)
      if (selectedChapter) {
        loadMCQs(selectedChapter)
      }
      setDeleteConfirm(null)
      setError('')
    } catch (err: any) {
      setError(err.message || 'MCQ মুছতে ব্যর্থ')
    }
  }

  // Delete Chapter
  const handleDeleteChapter = async (chapterId: number) => {
    try {
      await deleteChapter(chapterId)
      if (selectedBook) {
        loadChapters(selectedBook)
      }
      setDeleteConfirm(null)
      setError('')
    } catch (err: any) {
      setError(err.message || 'অধ্যায় মুছতে ব্যর্থ')
    }
  }

  // Delete Book
  const handleDeleteBook = async (bookId: number) => {
    try {
      await deleteBook(bookId)
      loadBooks()
      setSelectedBook(null)
      setChapters([])
      setMcqs([])
      setDeleteConfirm(null)
      setError('')
    } catch (err: any) {
      setError(err.message || 'বই মুছতে ব্যর্থ')
    }
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Back Button */}
      <div className="p-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-4 py-2 text-gray-300 hover:bg-gray-900 rounded-lg transition-colors font-medium border border-gray-800"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mx-4 p-4 bg-red-950 border-2 border-red-600 text-red-300 rounded-lg mb-4">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="mx-4 mb-6">
        <div className="flex gap-2 flex-wrap">
          {[
            { id: 'add-book', label: 'Add Book' },
            { id: 'add-chapter', label: 'Add Chapter' },
            { id: 'upload-mcq', label: 'Upload MCQ' },
            { id: 'delete', label: 'Delete Center' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white'
                  : 'bg-gray-900 text-gray-300 hover:bg-gray-800 border border-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 pb-8">
        {/* Add Book Tab */}
        {activeTab === 'add-book' && (
          <div className="bg-gray-900 rounded-2xl shadow-lg p-8 border border-gray-800">
            <h2 className="text-2xl font-bold text-white mb-6">Add Book</h2>
            <div className="space-y-4">
              <input
                type="text"
                value={bookName}
                onChange={(e) => setBookName(e.target.value)}
                placeholder="বইয়ের নাম (বাংলায়)"
                className="w-full px-4 py-3 border-2 border-gray-700 rounded-lg bg-gray-800 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
              />
              <button
                onClick={handleAddBook}
                className="w-full px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:shadow-lg transition-all font-semibold text-lg"
              >
                Add Book
              </button>
            </div>
          </div>
        )}

        {/* Add Chapter Tab */}
        {activeTab === 'add-chapter' && (
          <div className="bg-gray-900 rounded-2xl shadow-lg p-8 border border-gray-800">
            <h2 className="text-2xl font-bold text-white mb-6">Add Chapter</h2>
            <div className="space-y-4">
              <select
                value={selectedBook || ''}
                onChange={(e) => {
                  const bookId = parseInt(e.target.value)
                  setSelectedBook(bookId)
                  loadChapters(bookId)
                }}
                className="w-full px-4 py-3 border-2 border-gray-700 rounded-lg bg-gray-800 text-white focus:outline-none focus:border-blue-500"
              >
                <option value="">বই নির্বাচন করুন</option>
                {books.map(book => (
                  <option key={book.id} value={book.id}>
                    {book.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={chapterName}
                onChange={(e) => setChapterName(e.target.value)}
                placeholder="অধ্যায়ের নাম (বাংলায়)"
                className="w-full px-4 py-3 border-2 border-gray-700 rounded-lg bg-gray-800 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
              />
              <button
                onClick={handleAddChapter}
                className="w-full px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:shadow-lg transition-all font-semibold text-lg"
              >
                Add Chapter
              </button>
            </div>
          </div>
        )}

        {/* Upload MCQ Tab */}
        {activeTab === 'upload-mcq' && (
          <div className="bg-gray-900 rounded-2xl shadow-lg p-8 border border-gray-800">
            <div className="flex items-start justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Upload MCQ</h2>
              <button
                onClick={() => setShowFormatHelp(!showFormatHelp)}
                className="px-3 py-2 bg-gray-800 text-gray-300 rounded-lg hover:bg-gray-700 text-sm font-medium border border-gray-700"
              >
                {showFormatHelp ? 'Hide' : 'Show'} Format Guide
              </button>
            </div>

            {/* Format Help */}
            {showFormatHelp && (
              <div className="mb-6 p-4 bg-blue-950 border-l-4 border-blue-500 rounded">
                <h4 className="text-blue-300 font-bold mb-3">সঠিক ফরম্যাট উদাহরণ:</h4>
                <pre className="text-blue-200 text-xs bg-black p-3 rounded overflow-x-auto whitespace-pre-wrap break-words">
{`1. 'Compiler' এর প্রধান কাজ নিচের কোনটি?
ক) Source code কে Machine code এ রূপান্তর করা ✓
খ) শুধু কোডের ভুল খোঁজা
গ) ডাটাবেজ ব্যাকআপ নেওয়া
ঘ) গ্রাফিক্স ডিজাইন করা
ব্যাখ্যা: কম্পাইলার হাই-লেভেল ল্যাঙ্গুয়েজে লেখা সোর্স কোডকে একসাথে সম্পূর্ণ অবজেক্ট বা মেশিন কোডে রূপান্তর করে।

2. Identify the correct passive voice of: "The boy is flying a kite."
A) A kite was flown by the boy.
B) A kite is being flown by the boy. ✓
C) A kite has been flown by the boy.
D) A kite is flying by the boy.
Explanation: Present Continuous tense-এর passive করার নিয়ম হলো: Subject + am/is/are + being + V3 + by + Object।

3. 'কারক' শব্দটির অর্থ কী?
ক) যা ক্রিয়া সম্পাদন করে ✓
খ) যা পদ তৈরি করে
গ) যা বাক্য সংকুচিত করে
ঘ) যা বিভক্তি যুক্ত করে
ব্যাখ্যা: 'কারক' শব্দের অর্থ হলো যা ক্রিয়া সম্পাদন করে।`}
                </pre>
                <p className="text-blue-300 text-xs mt-3">
                  গুরুত্বপূর্ণ: প্রতিটি প্রশ্নের সাথে আলাদা line হতে হবে, শেষে টিক চিহ্ন (✓) রাখতে হবে সঠিক অপশনে। বাংলা/ইংরেজি/মিক্সড ভাষায় যেভাবেই দেন, সিস্টেম বুঝতে পারবে।
                </p>
              </div>
            )}
            <div className="space-y-4">
              <select
                value={selectedBook || ''}
                onChange={(e) => {
                  const bookId = parseInt(e.target.value)
                  setSelectedBook(bookId)
                  loadChapters(bookId)
                  setSelectedChapter(null)
                }}
                className="w-full px-4 py-3 border-2 border-gray-700 rounded-lg bg-gray-800 text-white focus:outline-none focus:border-blue-500"
              >
                <option value="">বই নির্বাচন করুন</option>
                {books.map(book => (
                  <option key={book.id} value={book.id}>
                    {book.name}
                  </option>
                ))}
              </select>

              {chapters.length > 0 && (
                <select
                  value={selectedChapter || ''}
                  onChange={(e) => {
                    const chapterId = parseInt(e.target.value)
                    setSelectedChapter(chapterId)
                    loadMCQs(chapterId)
                  }}
                  className="w-full px-4 py-3 border-2 border-gray-700 rounded-lg bg-gray-800 text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="">অধ্যায় নির্বাচন করুন</option>
                  {chapters.map(chapter => (
                    <option key={chapter.id} value={chapter.id}>
                      {chapter.name}
                    </option>
                  ))}
                </select>
              )}

              <textarea
                value={mcqText}
                onChange={(e) => {
                  setMcqText(e.target.value)
                  generateMCQPreview(e.target.value)
                  setPreviewError('')
                }}
                placeholder="MCQ টেক্সট এখানে পেস্ট করুন (শত শত বা হ��জার লাইন হতে পারে)"
                rows={12}
                className="w-full px-4 py-3 border-2 border-gray-700 rounded-lg bg-gray-800 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 font-mono text-sm"
              />

              {/* MCQ Preview */}
              {mcqPreview.length > 0 && (
                <div className="mt-4 p-4 bg-green-950 border-2 border-green-700 rounded-lg">
                  <h4 className="text-green-300 font-bold mb-3">প্রিভিউ: {mcqPreview.length}টি MCQ সনাক্ত করা হয়েছে</h4>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {mcqPreview.slice(0, 5).map((mcq, idx) => (
                      <div key={idx} className="text-green-200 text-sm bg-green-900 p-2 rounded">
                        <span className="font-semibold">{idx + 1}.</span> {mcq.question}
                      </div>
                    ))}
                    {mcqPreview.length > 5 && (
                      <div className="text-green-300 text-sm font-semibold">... এবং আরও {mcqPreview.length - 5}টি</div>
                    )}
                  </div>
                </div>
              )}

              {previewError && (
                <div className="mt-4 p-3 bg-yellow-950 border-2 border-yellow-600 rounded-lg text-yellow-300">
                  ⚠️ {previewError}
                </div>
              )}

              <button
                onClick={handleUploadMCQs}
                className="w-full px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:shadow-lg transition-all font-semibold text-lg"
              >
                Upload MCQ ({mcqPreview.length} প্রশ্ন)
              </button>
            </div>
          </div>
        )}

        {/* Delete Center Tab */}
        {activeTab === 'delete' && (
          <div className="bg-red-950 rounded-2xl shadow-lg p-8 border-2 border-red-700">
            <h2 className="text-2xl font-bold text-red-400 mb-6">Delete Center - Danger Zone</h2>

            {/* Delete Book */}
            <div className="mb-8">
              <h3 className="text-lg font-bold text-red-400 mb-4">Delete Book</h3>
              <select
                onChange={(e) => {
                  if (e.target.value) {
                    const bookId = parseInt(e.target.value)
                    const book = books.find(b => b.id === bookId)
                    if (book) {
                      setDeleteConfirm({ type: 'book', id: bookId, name: book.name })
                    }
                  }
                }}
                className="w-full px-4 py-3 border-2 border-red-600 rounded-lg focus:outline-none bg-red-900 text-white mb-4"
              >
                <option value="">বই নির্বাচন করুন মুছতে</option>
                {books.map(book => (
                  <option key={book.id} value={book.id}>
                    {book.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Delete Chapter */}
            <div className="mb-8">
              <h3 className="text-lg font-bold text-red-400 mb-4">Delete Chapter</h3>
              <select
                onChange={(e) => {
                  if (e.target.value) {
                    const bookId = parseInt(e.target.value)
                    setSelectedBook(bookId)
                    loadChapters(bookId)
                  }
                }}
                className="w-full px-4 py-3 border-2 border-red-600 rounded-lg focus:outline-none bg-red-900 text-white mb-4"
              >
                <option value="">বই নির্বাচন করুন</option>
                {books.map(book => (
                  <option key={book.id} value={book.id}>
                    {book.name}
                  </option>
                ))}
              </select>

              {chapters.length > 0 && (
                <select
                  onChange={(e) => {
                    if (e.target.value) {
                      const chapterId = parseInt(e.target.value)
                      const chapter = chapters.find(c => c.id === chapterId)
                      if (chapter) {
                        setDeleteConfirm({
                          type: 'chapter',
                          id: chapterId,
                          name: chapter.name,
                        })
                      }
                    }
                  }}
                  className="w-full px-4 py-3 border-2 border-red-600 rounded-lg focus:outline-none bg-red-900 text-white"
                >
                  <option value="">অধ্যায় নির্বাচন করুন মুছতে</option>
                  {chapters.map(chapter => (
                    <option key={chapter.id} value={chapter.id}>
                      {chapter.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Delete MCQ */}
            <div>
              <h3 className="text-lg font-bold text-red-400 mb-4">Delete Individual MCQ</h3>
              <select
                onChange={(e) => {
                  if (e.target.value) {
                    const bookId = parseInt(e.target.value)
                    setSelectedBook(bookId)
                    loadChapters(bookId)
                    setSelectedChapter(null)
                    setMcqs([])
                  }
                }}
                className="w-full px-4 py-3 border-2 border-red-600 rounded-lg focus:outline-none bg-red-900 text-white mb-4"
              >
                <option value="">বই নির্বাচন করুন</option>
                {books.map(book => (
                  <option key={book.id} value={book.id}>
                    {book.name}
                  </option>
                ))}
              </select>

              {chapters.length > 0 && (
                <select
                  onChange={(e) => {
                    if (e.target.value) {
                      const chapterId = parseInt(e.target.value)
                      setSelectedChapter(chapterId)
                      loadMCQs(chapterId)
                    }
                  }}
                  className="w-full px-4 py-3 border-2 border-red-600 rounded-lg focus:outline-none bg-red-900 text-white mb-4"
                >
                  <option value="">অধ্যায় নির্বাচন করুন</option>
                  {chapters.map(chapter => (
                    <option key={chapter.id} value={chapter.id}>
                      {chapter.name}
                    </option>
                  ))}
                </select>
              )}

              {selectedChapter && mcqs.length > 0 && (
                <div className="bg-red-900 rounded-lg p-4 border-2 border-red-600">
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {mcqs.map(mcq => (
                      <div
                        key={mcq.id}
                        className="flex items-center justify-between p-3 bg-red-950 rounded hover:bg-red-900 border border-red-700"
                      >
                        <span className="text-red-200 font-medium">
                          {mcq.question_number}. {mcq.question.substring(0, 50)}...
                        </span>
                        <button
                          onClick={() =>
                            setDeleteConfirm({
                              type: 'mcq',
                              id: mcq.id,
                              name: `Q${mcq.question_number}`,
                            })
                          }
                          className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 font-medium"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-2xl shadow-2xl p-8 max-w-sm w-full border-4 border-red-600">
            <h3 className="text-2xl font-bold text-red-400 mb-4">Confirm Delete</h3>
            <p className="text-gray-300 mb-6">
              {deleteConfirm.type === 'book' && `বই "${deleteConfirm.name}" এবং এর সমস্ত অধ্যায় ও MCQ মুছতে চান?`}
              {deleteConfirm.type === 'chapter' &&
                `অধ্যায় "${deleteConfirm.name}" এবং এর সমস্ত MCQ মুছতে চান?`}
              {deleteConfirm.type === 'mcq' && `প্রশ্ন "${deleteConfirm.name}" মুছতে চান?`}
            </p>
            <p className="text-red-400 font-bold mb-6">এই অ্যাকশন পরিবর্তন করা যাবে না!</p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-2 border-2 border-gray-700 text-gray-300 rounded-lg hover:bg-gray-800 hover:border-gray-600 font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (deleteConfirm.type === 'book') {
                    handleDeleteBook(deleteConfirm.id)
                  } else if (deleteConfirm.type === 'chapter') {
                    handleDeleteChapter(deleteConfirm.id)
                  } else if (deleteConfirm.type === 'mcq') {
                    handleDeleteMCQ(deleteConfirm.id)
                  }
                }}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-bold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
