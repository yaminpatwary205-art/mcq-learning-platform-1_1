'use server'

import { db } from '@/lib/db'
import { results } from '@/lib/db/schema'
import { desc, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

export async function saveResult(
  chapterId: number,
  totalQuestions: number,
  answered: number,
  correct: number,
  timeTakenSeconds: number
) {
  try {
    const accuracy = Math.round((correct / answered) * 100)

    await db.insert(results).values({
      chapter_id: chapterId,
      total_questions: totalQuestions,
      answered,
      correct,
      accuracy,
      time_taken_seconds: timeTakenSeconds,
    })

    revalidatePath('/')
    return { success: true, accuracy }
  } catch (error) {
    console.error('Error saving result:', error)
    throw new Error('ফলাফল সংরক্ষণ করতে ব্যর্থ হয়েছে')
  }
}

export async function getResults(chapterId: number) {
  try {
    return await db.query.results.findMany({
      where: eq(results.chapter_id, chapterId),
      orderBy: desc(results.created_at),
    })
  } catch (error) {
    console.error('Error fetching results:', error)
    return []
  }
}
