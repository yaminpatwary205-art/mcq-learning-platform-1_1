'use server'

import { db } from '@/lib/db'
import { chapters } from '@/lib/db/schema'
import { eq, desc } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

export async function getChaptersByBook(bookId: number) {
  try {
    return await db.query.chapters.findMany({
      where: eq(chapters.book_id, bookId),
      orderBy: desc(chapters.created_at),
    })
  } catch (error) {
    console.error('Error fetching chapters:', error)
    return []
  }
}

export async function addChapter(bookId: number, name: string) {
  if (!name.trim()) {
    throw new Error('অধ্যায়ের নাম খালি হতে পারে না')
  }

  try {
    const result = await db
      .insert(chapters)
      .values({ book_id: bookId, name: name.trim() })
      .returning()

    revalidatePath('/')
    return result[0]
  } catch (error) {
    console.error('Error adding chapter:', error)
    throw new Error('অধ্যায় যুক্ত করতে ব্যর্থ হয়েছে')
  }
}

export async function deleteChapter(chapterId: number) {
  try {
    await db.delete(chapters).where(eq(chapters.id, chapterId))
    revalidatePath('/')
    return { success: true }
  } catch (error) {
    console.error('Error deleting chapter:', error)
    throw new Error('অধ্যায় মুছতে ব্যর্থ হয়েছে')
  }
}
