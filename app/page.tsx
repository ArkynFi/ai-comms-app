'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const checkUser = async () => {
      const supabase = createClient();
      
      // Check for mock dev session first (only in browser)
      if (typeof window !== 'undefined') {
        const mockSession = localStorage.getItem('supabase.auth.token');
        if (mockSession) {
          try {
            const sessionData = JSON.parse(mockSession);
            if (sessionData.expires_at > Date.now()) {
              router.push('/dashboard');
              return;
            } else {
              // Mock session expired, remove it
              localStorage.removeItem('supabase.auth.token');
            }
          } catch (error) {
            // Invalid mock session, remove it
            console.warn('Invalid mock session, removing:', error);
            localStorage.removeItem('supabase.auth.token');
          }
        }
      }
      
      // Check real Supabase session
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        router.push('/dashboard');
      } else {
        router.push('/login');
      }
    };

    checkUser();
  }, [router]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="text-slate-600">Loading...</div>
    </div>
  );
}