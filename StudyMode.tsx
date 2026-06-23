'use client'

import { useState } from 'react'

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

const bengaliNumbers = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']

function convertTobengaliNumber(num: number): string {
  return String(num)
    .split('')
    .map(digit => bengaliNumbers[parseInt(digit)])
    .join('')
}

export default function StudyMode({
  book,
  chapter,
  mcqs,
  onBack,
}: {
  book: Book
  chapter: Chapter
  mcqs: MCQ[]
  onBack: () => void
}) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const currentMCQ = mcqs[currentIndex]

  const optionLabels = {
    a: 'ক',
    b: 'খ',
    c: 'গ',
    d: 'ঘ',
  }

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
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">{chapter.name}</h1>
          <div className="flex items-center justify-between text-gray-400">
            <p>Study Mode</p>
            <p>
              প্রশ্ন {convertTobengaliNumber(currentIndex + 1)} / {convertTobengaliNumber(mcqs.length)}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="bg-gray-900 rounded-lg shadow p-4 mb-8 border border-gray-800">
          <div className="w-full bg-gray-800 rounded-full h-3 overflow-hidden">
            <div
              className="bg-gradient-to-r from-blue-500 to-blue-600 h-full transition-all duration-300"
              style={{ width: `${((currentIndex + 1) / mcqs.length) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* MCQ Card */}
        {currentMCQ && (
          <div className="bg-gray-900 rounded-2xl shadow-lg p-8 mb-8 border border-gray-800">
            {/* Question */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">
                {convertTobengaliNumber(currentMCQ.question_number)}. {currentMCQ.question}
              </h2>
            </div>

            {/* Options */}
            <div className="space-y-4 mb-8">
              {(['a', 'b', 'c', 'd'] as const).map(key => {
                const optionText = currentMCQ[`option_${key}` as keyof typeof currentMCQ] as string
                const isCorrect = currentMCQ.correct_option === key
                const label = optionLabels[key]

                return (
                  <div
                    key={key}
                    className={`p-4 rounded-lg border-2 font-semibold text-lg transition-all ${
                      isCorrect
                        ? 'bg-blue-950 border-blue-500 text-blue-200'
                        : 'bg-gray-800 border-gray-700 text-gray-300'
                    }`}
                  >
                    <span className="font-bold">{label}</span> {optionText}
                  </div>
                )
              })}
            </div>

            {/* Explanation */}
            <div className="bg-yellow-950 border-l-4 border-yellow-600 p-6 rounded">
              <h3 className="font-bold text-yellow-400 mb-2">ব্যাখ্যা:</h3>
              <p className="text-yellow-200 leading-relaxed">{currentMCQ.explanation}</p>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex gap-4 justify-between">
          <button
            onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
            disabled={currentIndex === 0}
            className="px-6 py-3 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed border border-gray-600"
          >
            Previous
          </button>

          <button
            onClick={() => setCurrentIndex(Math.min(mcqs.length - 1, currentIndex + 1))}
            disabled={currentIndex === mcqs.length - 1}
            className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  )
}
