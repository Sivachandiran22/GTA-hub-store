'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { afterSignIn } from '@/lib/ui';

type GoogleId = {
  accounts: {
    id: {
      initialize: (o: Record<string, unknown>) => void;
      renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
    };
  };
};
declare global {
  interface Window { google?: GoogleId }
}

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const SCRIPT = 'https://accounts.google.com/gsi/client';

function loadGsi(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`);
    const s = existing ?? Object.assign(document.createElement('script'), { src: SCRIPT, async: true, defer: true });
    s.addEventListener('load', () => resolve());
    s.addEventListener('error', () => reject(new Error('Could not load Google sign-in')));
    if (!existing) document.head.appendChild(s);
  });
}

/**
 * Google's own "Continue with Google" button. Renders nothing until
 * NEXT_PUBLIC_GOOGLE_CLIENT_ID is set in Vercel, so the page never shows a dead button.
 */
export default function GoogleSignIn({ text = 'continue_with', redirectTo = '/dashboard' }: {
  text?: 'continue_with' | 'signin_with' | 'signup_with';
  redirectTo?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { loginWithGoogle } = useAuth();
  const [error, setError] = useState('');
  // kept in refs so Google's button is drawn once, not on every render
  const done = useRef({ loginWithGoogle, router, redirectTo });
  done.current = { loginWithGoogle, router, redirectTo };

  useEffect(() => {
    if (!CLIENT_ID || !ref.current) return;
    let cancelled = false;
    loadGsi()
      .then(() => {
        if (cancelled || !ref.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          ux_mode: 'popup',
          callback: async ({ credential }: { credential: string }) => {
            setError('');
            const { loginWithGoogle: signIn, router: r, redirectTo: to } = done.current;
            const res = await signIn(credential);
            if (res.success) r.push(afterSignIn(to));
            else setError(res.error || 'Google sign-in failed');
          },
        });
        window.google.accounts.id.renderButton(ref.current, {
          type: 'standard',
          theme: 'filled_black',
          size: 'large',
          shape: 'pill',
          text,
          logo_alignment: 'center',
          width: Math.min(ref.current.offsetWidth || 400, 400),
        });
      })
      .catch(() => !cancelled && setError('Google sign-in could not load. Use email instead.'));
    return () => { cancelled = true; };
  }, [text]);

  if (!CLIENT_ID) return null;
  return (
    <div>
      {/* color-scheme: light stops the browser painting a white box behind Google's iframe on this dark page */}
      <div ref={ref} className="flex min-h-[44px] w-full justify-center" style={{ colorScheme: 'light' }} />
      {error && <p className="mt-3 text-center text-accent" role="alert">{error}</p>}
      <div className="my-8 flex items-center gap-4 text-[15px] text-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-line" /> or with email <span className="h-px flex-1 bg-line" />
      </div>
    </div>
  );
}
