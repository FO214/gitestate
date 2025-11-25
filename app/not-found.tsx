'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import Navbar from './components/Navbar';
import SearchInput from './components/SearchInput';

export default function NotFound() {
  return (
    <div className="min-h-screen">
      <div className="animated-gradient-bg grid-pattern" />
      <Navbar />
      
      <main className="relative z-10 flex flex-col items-center justify-center min-h-screen px-6 pt-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-xl"
        >
          <div className="text-9xl font-bold gradient-text mb-6">404</div>
          <h1 className="text-3xl font-bold mb-4">Page not found</h1>
          <p className="text-[var(--foreground-muted)] mb-8">
            The page you&apos;re looking for doesn&apos;t exist or has been moved.
          </p>
          
          <div className="space-y-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 glow-button"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              Go Home
            </Link>
            
            <p className="text-[var(--foreground-muted)]">or search for a user:</p>
            
            <div className="max-w-md mx-auto">
              <SearchInput />
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}

