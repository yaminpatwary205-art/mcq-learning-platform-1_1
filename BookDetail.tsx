'use client'

import { useState } from 'react'
import { getMCQsByChapter } from '@/app/actions/mcqs'
import StudyMode from './StudyMode'
import PracticeMode from './PracticeMode'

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
  option_a: string
  option_b: string
  option_c: string
  option_d: string
  correct_option: string
  explanation: string
}

export default function BookDetail({
  book,
  chapters,
  onBack,
}: {
  book: Book
  chapters: Chapter[]
  onBack: () => void
}) {
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null)
  const [mcqs, setMcqs] = useState<MCQ[]>([])
  const [mode, setMode] = useState<'selection' | 'study' | 'practice' | 'full-book'>('selection')
  const [loadingMCQs, setLoadingMCQs] = useState(false)

  const handleChapterSelect = async (chapter: Chapter) => {
    try {
      setLoadingMCQs(true)
      const data = await getMCQsByChapter(chapter.id)
      setMcqs(data)
      setSelectedChapter(chapter)
    } catch (error) {
      console.error('Error loading MCQs:', error)
    } finally {
      setLoadingMCQs(false)
    }
  }

  const handleFullBookPractice = async () => {
    try {
      setLoadingMCQs(true)
      // Load MCQs from all chapters
      const allMCQs: MCQ[] = []
      for (const chapter of chapters) {
        const data = await getMCQsByChapter(chapter.id)
        allMCQs.push(...data)
      }
      // Shuffle MCQs
      setMcqs(allMCQs.sort(() => Math.random() - 0.5))
      setSelectedChapter(null)
      setMode('full-book')
    } catch (error) {
      console.error('Error loading MCQs:', error)
    } finally {
      setLoadingMCQs(false)
    }
  }

  // Study Mode
  if (mode === 'study' && selectedChapter && mcqs.length > 0) {
    return (
      <StudyMode
        book={book}
        chapter={selectedChapter}
        mcqs={mcqs}
        onBack={() => {
          setMode('selection')
          setSelectedChapter(null)
          setMcqs([])
        }}
      />
    )
  }

  // Practice Mode
  if ((mode === 'practice' || mode === 'full-book') && mcqs.length > 0) {
    return (
      <PracticeMode
        book={book}
        chapter={selectedChapter}
        mcqs={mcqs}
        isFullBook={mode === 'full-book'}
        onBack={() => {
          setMode('selection')
          setSelectedChapter(null)
          setMcqs([])
        }}
      />
    )
  }

  // Chapter Selection
  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Back Button */}
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-4 py-2 text-gray-300 hover:bg-gray-900 rounded-lg transition-colors font-medium mb-6 border border-gray-800"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        {/* Header */}
        <div className={`bg-gradient-to-br ${book.gradient} rounded-2xl shadow-lg p-8 text-white mb-8`}>
          <h1 className="text-4xl font-bold mb-2 text-balance">{book.name}</h1>
          <p className="text-white opacity-90">Select a chapter or practice the full book</p>
        </div>

        {/* Full Book Practice Button */}
        {chapters.length > 0 && (
          <div className="mb-8">
            <button
              onClick={handleFullBookPractice}
              disabled={loadingMCQs}
              className={`w-full px-6 py-4 bg-gradient-to-r from-yellow-400 to-orange-500 text-white rounded-2xl hover:shadow-lg transition-all font-bold text-lg ${
                loadingMCQs ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105'
              }`}
            >
              {loadingMCQs ? 'Loading...' : '📚 Full Book Practice'}
            </button>
          </div>
        )}

        {/* Chapters Grid */}
        {chapters.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {chapters.map(chapter => (
              <div
                key={chapter.id}
                className="bg-gray-900 rounded-2xl shadow-md hover:shadow-lg transition-all p-6 border border-gray-800"
              >
                <h3 className="text-xl font-bold text-white mb-4">{chapter.name}</h3>
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      handleChapterSelect(chapter)
                      setMode('study')
                    }}
                    disabled={loadingMCQs}
                    className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-semibold disabled:opacity-50"
                  >
                    Study Mode
                  </button>
                  <button
                    onClick={() => {
                      handleChapterSelect(chapter)
                      setMode('practice')
                    }}
                    disabled={loadingMCQs}
                    className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors font-semibold disabled:opacity-50"
                  >
                    Practice Mode
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-gray-900 rounded-2xl shadow-lg p-12 text-center border border-gray-800">
            <svg
              className="w-16 h-16 mx-auto text-gray-600 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M12 6.253v13m0-13C6.5 6.253 2 10.753 2 16.5S6.5 26.753 12 26.753s10-4.5 10-10.253S17.5 6.253 12 6.253z"
              />
            </svg>
            <h2 className="text-2xl font-bold text-white mb-2">কোন অধ্যায় নেই</h2>
            <p className="text-gray-400">Admin Panel থেকে অধ্যায় যুক্ত করুন শুরু করতে।</p>
          </div>
        )}
      </div>
    </div>
  )
}
