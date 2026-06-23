'use server'

import { db } from '@/lib/db'
import { books, chapters, mcqs } from '@/lib/db/schema'
import { eq, desc } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

const gradients = [
  'from-blue-400 to-blue-600',
  'from-purple-400 to-purple-600',
  'from-pink-400 to-pink-600',
  'from-green-400 to-green-600',
  'from-orange-400 to-orange-600',
  'from-red-400 to-red-600',
  'from-indigo-400 to-indigo-600',
  'from-cyan-400 to-cyan-600',
]

export async function getAllBooks() {
  try {
    return await db.query.books.findMany({
      orderBy: desc(books.created_at),
    })
  } catch (error) {
    console.error('Error fetching books:', error)
    return []
  }
}

export async function addBook(name: string) {
  if (!name.trim()) {
    throw new Error('বইয়ের নাম খালি হতে পারে না')
  }

  const gradient = gradients[Math.floor(Math.random() * gradients.length)]

  try {
    const result = await db
      .insert(books)
      .values({ name: name.trim(), gradient })
      .returning()

    revalidatePath('/')
    return result[0]
  } catch (error) {
    console.error('Error adding book:', error)
    throw new Error('বই যুক্ত করতে ব্যর্থ হয়েছে')
  }
}

export async function deleteBook(bookId: number) {
  try {
    await db.delete(books).where(eq(books.id, bookId))
    revalidatePath('/')
    return { success: true }
  } catch (error) {
    console.error('Error deleting book:', error)
    throw new Error('বই মুছতে ব্যর্থ হয়েছে')
  }
}
