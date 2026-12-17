
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../../lib/supabase';

export default function ConfirmRecovery() {
  const router = useRouter();
  const [message, setMessage] = useState('Verifying your password reset link...');

  useEffect(() => {
    async function verifyLink() {
      const params = new URLSearchParams(window.location.search);
      const tokenHash = params.get('token_hash');
      const type = params.get('type');

      if (!tokenHash || type !== 'recovery') {
        setMessage('Invalid or expired recovery link. Please request a new one.');
        return;
      }
          if (!supabase) {
        setMessage('Unable to connect to Supabase. Please try again.');
        return;
      }

      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: 'recovery',
      });

      if (error) {
        setMessage('This recovery link is invalid or expired. Please request a new one.');
        return;
      }
      router.replace('/update-password');
        setMessage('This recovery link is invalid or expired. Please request a new one.');
        return;
      }

      router.replace('/update-password');
    }

    verifyLink();
  }, [router]);

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border p-6 text-center">
        <h1 className="text-2xl font-bold mb-3">Password Recovery</h1>
        <p>{message}</p>
      </div>
    </main>
  );
}
