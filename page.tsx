'use client'

import { useState } from 'react'
import Header from '@/components/Header'
import HomePage from '@/components/HomePage'

export default function Page() {
  return (
    <main className="min-h-screen bg-white">
      <Header />
      <HomePage />
    </main>
  )
}
