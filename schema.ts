import { pgTable, serial, text, integer, char, timestamp } from 'drizzle-orm/pg-core'

export const books = pgTable('books', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  gradient: text('gradient').notNull(),
  created_at: timestamp('created_at').defaultNow(),
})

export const chapters = pgTable('chapters', {
  id: serial('id').primaryKey(),
  book_id: integer('book_id').notNull(),
  name: text('name').notNull(),
  created_at: timestamp('created_at').defaultNow(),
})

export const mcqs = pgTable('mcqs', {
  id: serial('id').primaryKey(),
  chapter_id: integer('chapter_id').notNull(),
  question_number: integer('question_number').notNull(),
  question: text('question').notNull(),
  option_a: text('option_a').notNull(),
  option_b: text('option_b').notNull(),
  option_c: text('option_c').notNull(),
  option_d: text('option_d').notNull(),
  correct_option: char('correct_option', { length: 1 }).notNull(),
  explanation: text('explanation').notNull(),
  created_at: timestamp('created_at').defaultNow(),
})

export const results = pgTable('results', {
  id: serial('id').primaryKey(),
  chapter_id: integer('chapter_id').notNull(),
  total_questions: integer('total_questions').notNull(),
  answered: integer('answered').notNull(),
  correct: integer('correct').notNull(),
  accuracy: integer('accuracy').notNull(),
  time_taken_seconds: integer('time_taken_seconds').notNull(),
  created_at: timestamp('created_at').defaultNow(),
})
