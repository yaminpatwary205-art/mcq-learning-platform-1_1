'use client'

import { useState, useEffect } from 'react'
import { saveResult } from '@/app/actions/results'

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

const bengaliNumbers = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९']

function convertTobengaliNumber(num: number): string {
  return String(num)
    .split('')
    .map(digit => bengaliNumbers[parseInt(digit)])
    .join('')
}

type QuizState = 'setup' | 'running' | 'finished'

export default function PracticeMode({
  book,
  chapter,
  mcqs: allMCQs,
  isFullBook,
  onBack,
}: {
  book: Book
  chapter: Chapter | null
  mcqs: MCQ[]
  isFullBook: boolean
  onBack: () => void
}) {
  const [quizState, setQuizState] = useState<QuizState>('setup')
  const [selectedCount, setSelectedCount] = useState(10)
  const [selectedTime, setSelectedTime] = useState(15)
  const [mcqs, setMcqs] = useState<MCQ[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [timeLeft, setTimeLeft] = useState(0)
  const [answers, setAnswers] = useState<{ [key: number]: string }>({})
  const [showFeedback, setShowFeedback] = useState(false)
  const [feedbackCorrect, setFeedbackCorrect] = useState(false)
  const [results, setResults] = useState<{ correct: number; total: number; accuracy: number } | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (quizState === 'running' && timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000)
      return () => clearTimeout(timer)
    } else if (quizState === 'running' && timeLeft === 0) {
      handleTimeOut()
    }
  }, [timeLeft, quizState])

  const handleStartQuiz = () => {
    const count = Math.min(selectedCount, allMCQs.length)
    const selected = allMCQs.slice(0, count).sort(() => Math.random() - 0.5)
    setMcqs(selected)
    setTimeLeft(selectedTime * 60)
    setAnswers({})
    setCurrentIndex(0)
    setShowFeedback(false)
    setQuizState('running')
  }

  const handleTimeOut = () => {
    const correct = Object.keys(answers).filter(
      idx => mcqs[parseInt(idx)].correct_option === answers[idx]
    ).length
    setResults({
      correct,
      total: mcqs.length,
      accuracy: Math.round((correct / answers.length || 0) * 100),
    })
    setQuizState('finished')
  }

  const handleAnswerSelect = (option: string) => {
    const newAnswers = { ...answers, [currentIndex]: option }
    setAnswers(newAnswers)

    const currentMCQ = mcqs[currentIndex]
    const isCorrect = currentMCQ.correct_option === option

    setFeedbackCorrect(isCorrect)
    setShowFeedback(true)

    // Auto move to next after 1.5 seconds
    setTimeout(() => {
      if (currentIndex < mcqs.length - 1) {
        setCurrentIndex(currentIndex + 1)
        setShowFeedback(false)
      } else {
        // Quiz finished
        const totalCorrect = Object.keys(newAnswers).filter(
          idx => mcqs[parseInt(idx)].correct_option === newAnswers[idx]
        ).length
        setResults({
          correct: totalCorrect,
          total: mcqs.length,
          accuracy: Math.round((totalCorrect / mcqs.length) * 100),
        })
        setQuizState('finished')
      }
    }, 1500)
  }

  const handleFinishQuiz = async () => {
    const correct = Object.keys(answers).filter(
      idx => mcqs[parseInt(idx)].correct_option === answers[idx]
    ).length
    const accuracy = Math.round((correct / mcqs.length) * 100)
    const timeTaken = selectedTime * 60 - timeLeft

    setResults({
      correct,
      total: mcqs.length,
      accuracy,
    })

    if (chapter) {
      try {
        setSaving(true)
        await saveResult(chapter.id, mcqs.length, mcqs.length, correct, timeTaken)
      } catch (error) {
        console.error('Error saving result:', error)
      } finally {
        setSaving(false)
      }
    }

    setQuizState('finished')
  }

  if (quizState === 'setup') {
    return (
      <div className="min-h-screen bg-black">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <button
            onClick={onBack}
            className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-800 rounded-lg transition-colors font-medium mb-6"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>

          <div className="bg-gray-900 rounded-2xl border border-gray-800 shadow-lg p-12">
            <h1 className="text-3xl font-bold text-white mb-2">Practice Mode Setup</h1>
            <p className="text-gray-400 mb-8">আপনার কুইজ কাস্টমাইজ করুন</p>

            <div className="space-y-8">
              {/* Question Count */}
              <div>
                <label className="block text-lg font-semibold text-gray-700 mb-4">
                  প্রশ্নের সংখ্যা: {convertTobengaliNumber(selectedCount)}
                </label>
                <input
                  type="range"
                  min="1"
                  max={Math.min(50, allMCQs.length)}
                  value={selectedCount}
                  onChange={(e) => setSelectedCount(parseInt(e.target.value))}
                  className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-gray-400 text-sm mt-2">
                  <span>১</span>
                  <span>{convertTobengaliNumber(Math.min(50, allMCQs.length))}</span>
                </div>
              </div>

              {/* Time Limit */}
              <div>
                <label className="block text-lg font-semibold text-gray-700 mb-4">
                  সময় সীমা: {convertTobengaliNumber(selectedTime)} মিনিট
                </label>
                <select
                  value={selectedTime}
                  onChange={(e) => setSelectedTime(parseInt(e.target.value))}
                  className="w-full px-4 py-3 border-2 border-gray-700 rounded-lg focus:outline-none focus:border-blue-500 text-lg"
                >
                  {[5, 10, 15, 20, 30, 45, 60].map(time => (
                    <option key={time} value={time}>
                      {convertTobengaliNumber(time)} মিনিট
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              onClick={handleStartQuiz}
              className="w-full mt-12 px-6 py-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:shadow-lg transition-all font-bold text-lg"
            >
              Start Quiz
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (quizState === 'finished' && results) {
    return (
      <div className="min-h-screen bg-black">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <button
            onClick={onBack}
            className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-800 rounded-lg transition-colors font-medium mb-6"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>

          <div className="bg-gray-900 rounded-2xl border border-gray-800 shadow-lg p-12 text-center">
            <div className="mb-8">
              <div
                className={`text-6xl font-bold mb-4 ${
                  results.accuracy >= 80 ? 'text-green-600' : results.accuracy >= 60 ? 'text-blue-600' : 'text-red-600'
                }`}
              >
                {results.accuracy}%
              </div>
            </div>

            <h1 className="text-3xl font-bold text-white mb-8">Quiz Result</h1>

            <div className="space-y-4 mb-8 bg-gray-50 rounded-xl p-6">
              <div className="flex justify-between items-center text-lg">
                <span className="text-gray-700">Total Questions:</span>
                <span className="font-bold text-xl">{convertTobengaliNumber(results.total)}</span>
              </div>
              <div className="flex justify-between items-center text-lg">
                <span className="text-gray-700">Correct:</span>
                <span className="font-bold text-xl text-green-600">{convertTobengaliNumber(results.correct)}</span>
              </div>
              <div className="flex justify-between items-center text-lg">
                <span className="text-gray-700">Accuracy:</span>
                <span className="font-bold text-xl text-blue-600">{results.accuracy}%</span>
              </div>
            </div>

            {/* Performance Feedback */}
            <div className="mb-8 p-6 bg-blue-50 border-l-4 border-blue-500 rounded text-left">
              <p className="text-gray-700 leading-relaxed">
                {results.accuracy >= 90 &&
                  'অসাধারণ! আপনি এই পরীক্ষায় চমৎকার পারফরম্যান্স দিয়েছেন। আপনি এই বিষয়ে দক্ষ।'}
                {results.accuracy >= 75 && results.accuracy < 90 &&
                  'খুব ভাল! আপনার পারফরম্যান্স ভাল হয়েছে। আরও অনুশীলন করে আরও ভাল হতে পারবেন।'}
                {results.accuracy >= 60 && results.accuracy < 75 &&
                  'গড়! আপনার বোঝাপড়া মোটামুটি ভাল। কিছু দুর্বল এলাকায় আরও ফোকাস করুন।'}
                {results.accuracy < 60 &&
                  'অনুশীলন প্রয়োজন। আরও বেশি অধ্যয়ন এবং অনুশীলন করে এই বিষয়ে আপনার দক্ষতা বৃদ্ধি করুন।'}
              </p>
            </div>

            <div className="flex gap-4">
              <button
                onClick={onBack}
                className="flex-1 px-6 py-3 border-2 border-gray-700 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
              >
                Back to Chapters
              </button>
              <button
                onClick={() => {
                  setQuizState('setup')
                  setAnswers({})
                  setCurrentIndex(0)
                }}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:shadow-lg transition-all font-semibold"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!mcqs.length || currentIndex >= mcqs.length) {
    return null
  }

  const currentMCQ = mcqs[currentIndex]
  const answered = Object.keys(answers).length

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Timer and Progress */}
        <div className="bg-gray-900 rounded-lg shadow p-4 mb-6 border border-gray-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-white text-sm font-semibold">উত্তর দেওয়া হয়েছে: {convertTobengaliNumber(answered)} / {convertTobengaliNumber(mcqs.length)}</p>
            </div>
            <div className={`text-3xl font-bold ${timeLeft < 60 ? 'text-red-400' : 'text-green-400'}`}>
              {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
            </div>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-3 overflow-hidden">
            <div
              className="bg-gradient-to-r from-blue-500 to-blue-600 h-full transition-all duration-300"
              style={{ width: `${((currentIndex + 1) / mcqs.length) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* MCQ Card */}
        <div className="bg-gray-900 rounded-2xl border border-gray-800 shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-white mb-6">
            {convertTobengaliNumber(currentIndex + 1)}. {currentMCQ.question}
          </h2>

          <div className="space-y-3">
            {(['a', 'b', 'c', 'd'] as const).map(key => {
              const optionText = currentMCQ[`option_${key}` as keyof typeof currentMCQ] as string
              const label = { a: 'ক', b: 'খ', c: 'গ', d: 'ঘ' }[key]
              const isSelected = answers[currentIndex] === key
              const isCorrect = currentMCQ.correct_option === key

              let bgColor = 'bg-black'
              let borderColor = 'border-gray-700'

              if (showFeedback && isSelected) {
                if (feedbackCorrect) {
                  bgColor = 'bg-green-950'
                  borderColor = 'border-green-500'
                } else {
                  bgColor = 'bg-red-950'
                  borderColor = 'border-red-500'
                }
              }

              if (showFeedback && isCorrect && !isSelected) {
                bgColor = 'bg-blue-100'
                borderColor = 'border-blue-500'
              }

              return (
                <button
                  key={key}
                  onClick={() => !showFeedback && handleAnswerSelect(key)}
                  disabled={showFeedback}
                  className={`w-full p-4 rounded-lg border-2 font-semibold text-lg text-left transition-all ${bgColor} ${borderColor} ${
                    showFeedback ? 'cursor-not-allowed' : 'hover:shadow-md'
                  }`}
                >
                  <span className="font-bold">{label}</span> {optionText}
                </button>
              )
            })}
          </div>

          {/* Explanation when wrong */}
          {showFeedback && !feedbackCorrect && (
            <div className="mt-6 p-4 bg-yellow-50 border-l-4 border-yellow-500 rounded">
              <p className="text-gray-700">
                <span className="font-bold">ব্যাখ্যা:</span> {currentMCQ.explanation}
              </p>
            </div>
          )}
        </div>

        {/* Finish Button */}
        {!showFeedback && answered === mcqs.length && (
          <button
            onClick={handleFinishQuiz}
            disabled={saving}
            className="w-full px-6 py-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:shadow-lg transition-all font-bold text-lg disabled:opacity-50"
          >
            {saving ? 'Saving Result...' : 'Finish Quiz'}
          </button>
        )}
      </div>
    </div>
  )
}
