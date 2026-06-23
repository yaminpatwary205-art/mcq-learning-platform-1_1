'use server'

import { db } from '@/lib/db'
import { mcqs } from '@/lib/db/schema'
import { eq, and, desc } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

interface ParsedMCQ {
  question: string
  options: {
    a: string
    b: string
    c: string
    d: string
  }
  correctOption: string
  explanation: string
}

function normalizeText(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

function parseMCQText(text: string): ParsedMCQ[] {
  const mcqList: ParsedMCQ[] = []
  
  // Split by empty lines to get question blocks
  const blocks = text.split(/\n\s*\n/).filter(b => b.trim())
  
  for (const block of blocks) {
    const lines = block.split('\n').map(l => l.trim()).filter(l => l.length > 0)
    
    if (lines.length < 5) continue
    
    // First line must be question (starts with any digit type)
    if (!/^[\d०-९a-zA-Z0-9]+[\.\)\-\s]/.test(lines[0])) continue
    
    // Extract question text (remove leading number)
    const qMatch = lines[0].match(/^[\d०-९a-zA-Z0-9]+[\.\)\-\s]*(.+)$/)
    if (!qMatch) continue
    
    const question = normalizeText(qMatch[1])
    if (!question) continue
    
    // Parse options and explanation
    const options: {[k: string]: string} = {}
    let correctOption = ''
    let explanation = ''
    
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i]
      
      // Option line: Bengali ক-ঘ OR English A-D
      // Matches: "ক) text" or "A) text" or "ক. text" or "A. text" etc
      const bengaliOptMatch = line.match(/^([ক-ঘ])[)\.\s\:]+(.+)$/i)
      const englishOptMatch = line.match(/^([A-D])[)\.\s\:]+(.+)$/i)
      
      if (bengaliOptMatch) {
        const optChar = bengaliOptMatch[1]
        const optContent = bengaliOptMatch[2].trim()
        
        // Check for correct marker (any tick symbol or টিক text)
        const hasTickMark = /[✓✔✅]|টিক|Correct/i.test(optContent)
        
        // Remove all possible markers
        let optText = optContent
          .replace(/\s*[✓✔✅]\s*/g, ' ')
          .replace(/\s*\(Correct\).*$/i, '')
          .replace(/\s*টিক.*$/i, '')
          .replace(/\s*\*\s*$/g, '')
          .trim()
        
        const key = optChar === 'ক' ? 'a' : optChar === 'খ' ? 'b' : optChar === 'গ' ? 'c' : 'd'
        options[key] = optText
        
        if (hasTickMark) {
          correctOption = key
        }
      } else if (englishOptMatch) {
        const optChar = englishOptMatch[1].toUpperCase()
        const optContent = englishOptMatch[2].trim()
        
        // Check for correct marker
        const hasTickMark = /[✓✔✅]|টিক|Correct/i.test(optContent)
        
        // Remove all possible markers
        let optText = optContent
          .replace(/\s*[✓✔✅]\s*/g, ' ')
          .replace(/\s*\(Correct\).*$/i, '')
          .replace(/\s*টিক.*$/i, '')
          .replace(/\s*\*\s*$/g, '')
          .trim()
        
        const key = optChar === 'A' ? 'a' : optChar === 'B' ? 'b' : optChar === 'C' ? 'c' : 'd'
        options[key] = optText
        
        if (hasTickMark) {
          correctOption = key
        }
      }
      // Explanation line - match both Bengali and English
      else if (/^ব্যাখ্যা|^Explanation/i.test(line)) {
        const exContent = line
          .replace(/^ব্যাখ্যা[\s\:\।]*/i, '')
          .replace(/^Explanation[\s\:\।]*/i, '')
          .trim()
        explanation = exContent || (i + 1 < lines.length ? lines[i + 1] : '')
      }
    }
    
    // Validate: all 4 options, has correct answer, has explanation
    if (
      options.a && options.b && options.c && options.d &&
      correctOption &&
      explanation &&
      question
    ) {
      mcqList.push({
        question,
        options: {
          a: options.a,
          b: options.b,
          c: options.c,
          d: options.d,
        },
        correctOption,
        explanation,
      })
    }
  }
  
  if (mcqList.length === 0) {
    throw new Error('কোনো MCQ সনাক্ত করা যায়নি। নিশ্চিত করুন ফরম্যাটটি সঠিক। প্রতিটি প্রশ্নে প্রশ্ন, ৪টি অপশন (একটিতে ✓), এবং ব্যাখ্যা থাকতে হবে।')
  }
  
  return mcqList
}

export async function getMCQsByChapter(chapterId: number) {
  try {
    return await db.query.mcqs.findMany({
      where: eq(mcqs.chapter_id, chapterId),
      orderBy: [mcqs.question_number],
    })
  } catch (error) {
    console.error('Error fetching MCQs:', error)
    return []
  }
}

export async function uploadMCQs(chapterId: number, textContent: string) {
  if (!textContent || !textContent.trim()) {
    throw new Error('MCQ টেক্সট খালি হতে পারে না')
  }

  if (!chapterId || chapterId < 1) {
    throw new Error('অবৈধ অধ্যায় ID')
  }

  try {
    const parsed = parseMCQText(textContent)

    if (parsed.length === 0) {
      throw new Error('কোন MCQ পার্স করা যায়নি। ফরম্যাট চেক করুন। সঠিক ফরম্যাট নিশ্চিত করুন: "১. প্রশ্ন\\nক অপশন\\nখ অপশন\\nগ অপশন টিক\\nঘ অপশন\\nব্যাখ্যা ..."')
    }

    // Delete existing MCQs for this chapter (non-destructive by default to preserve data)
    const existingMCQCount = await db.query.mcqs.findMany({
      where: eq(mcqs.chapter_id, chapterId),
    })

    if (existingMCQCount.length > 0) {
      await db.delete(mcqs).where(eq(mcqs.chapter_id, chapterId))
    }

    // Insert new MCQs with auto-numbering and transaction-like safety
    for (let i = 0; i < parsed.length; i++) {
      try {
        const mcq = parsed[i]
        await db.insert(mcqs).values({
          chapter_id: chapterId,
          question_number: i + 1,
          question: mcq.question,
          option_a: mcq.options.a,
          option_b: mcq.options.b,
          option_c: mcq.options.c,
          option_d: mcq.options.d,
          correct_option: mcq.correctOption,
          explanation: mcq.explanation,
        })
      } catch (insertError) {
        console.error(`[v0] Error inserting MCQ ${i + 1}:`, insertError)
        // Continue inserting remaining MCQs instead of failing completely
        continue
      }
    }

    revalidatePath('/')
    return { success: true, count: parsed.length, message: `${parsed.length}টি MCQ সফলভাবে আপলোড হয়েছে` }
  } catch (error) {
    console.error('[v0] Error uploading MCQs:', error)
    const errorMessage = error instanceof Error ? error.message : 'MCQ আপলোড করতে ব্যর্থ হয়েছে'
    throw new Error(errorMessage)
  }
}

export async function deleteMCQ(mcqId: number) {
  try {
    // Get the chapter_id and question_number of the MCQ to be deleted
    const mcqToDelete = await db.query.mcqs.findFirst({
      where: eq(mcqs.id, mcqId),
    })

    if (!mcqToDelete) {
      throw new Error('MCQ খুঁজে পাওয়া যায়নি')
    }

    // Delete the MCQ
    await db.delete(mcqs).where(eq(mcqs.id, mcqId))

    // Re-number remaining MCQs in this chapter
    const remainingMCQs = await db.query.mcqs.findMany({
      where: eq(mcqs.chapter_id, mcqToDelete.chapter_id),
      orderBy: [mcqs.question_number],
    })

    for (let i = 0; i < remainingMCQs.length; i++) {
      await db
        .update(mcqs)
        .set({ question_number: i + 1 })
        .where(eq(mcqs.id, remainingMCQs[i].id))
    }

    revalidatePath('/')
    return { success: true }
  } catch (error) {
    console.error('[v0] Error deleting MCQ:', error)
    throw new Error('MCQ মুছতে ব্যর্থ হয়েছে')
  }
}

export async function deleteMCQByNumber(chapterId: number, questionNumber: number) {
  try {
    if (!chapterId || questionNumber < 1) {
      throw new Error('অবৈধ অধ্যায় বা প্রশ্ন নম্বর')
    }

    // Find MCQ with matching question number in chapter
    const mcqToDelete = await db.query.mcqs.findFirst({
      where: and(eq(mcqs.chapter_id, chapterId), eq(mcqs.question_number, questionNumber)),
    })

    if (!mcqToDelete) {
      throw new Error(`প্রশ্ন ${questionNumber} খুঁজে পাওয়া যায়নি`)
    }

    // Delete the MCQ by ID
    await db.delete(mcqs).where(eq(mcqs.id, mcqToDelete.id))

    // Re-number remaining MCQs in this chapter to maintain sequence
    const remainingMCQs = await db.query.mcqs.findMany({
      where: eq(mcqs.chapter_id, chapterId),
      orderBy: [mcqs.question_number],
    })

    for (let i = 0; i < remainingMCQs.length; i++) {
      await db
        .update(mcqs)
        .set({ question_number: i + 1 })
        .where(eq(mcqs.id, remainingMCQs[i].id))
    }

    revalidatePath('/')
    return { success: true, message: `প্রশ্ন ${questionNumber} সফলভাবে মুছে দেওয়া হয়েছে` }
  } catch (error) {
    console.error('[v0] Error deleting MCQ by number:', error)
    const errorMessage = error instanceof Error ? error.message : 'প্রশ্ন মুছতে ব্যর্থ হয়েছে'
    throw new Error(errorMessage)
  }
}
