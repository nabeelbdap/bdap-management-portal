
'use client';

import { useState } from 'react';
import { supabase } from '../../lib/supabase';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage('');
if (!supabase) {
  setMessage('Unable to connect to Supabase. Please try again.');
  setLoading(false);
  return;
}
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'https://bdap-management-portal.vercel.app/update-password',
    });

    setLoading(false);

    if (error) {
      setMessage(error.message);
    } else {
      setMessage('Please check your email for the password reset link.');
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={handleSubmit} className="w-full max-w-md space-y-4 rounded-xl border p-6">
        <h1 className="text-2xl font-bold">Forgot Password?</h1>
        <p>Enter your registered email address to receive a password reset link.</p>

        <input
          type="email"
          placeholder="Your email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full border rounded-lg p-3"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 text-white p-3"
        >
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>

        {message && <p>{message}</p>}
      </form>
    </main>
  );
}
