'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Alert } from '@/components/ui/basics';

/** Shows a temporary password once, ready to pass on to the owner. */
export default function Credentials({ login, password, url }: { login: string; password: string; url?: string | null }) {
  const [copied, setCopied] = useState(false);
  const loginUrl = `${url ?? (typeof window === 'undefined' ? '' : window.location.origin)}/admin/login`;
  const text = `Login: ${loginUrl}\nUser: ${login}\nTemporary password: ${password}\n(You will be asked to choose your own password.)`;

  const copy = async () => {
    await navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false));
  };

  return (
    <div className="space-y-3">
      <Alert kind="warning">Send these to the owner now. The password is shown only once.</Alert>
      <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-gray-100 p-3 text-sm">{text}</pre>
      <button type="button" className="btn-secondary text-sm" onClick={copy}>
        {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );
}
