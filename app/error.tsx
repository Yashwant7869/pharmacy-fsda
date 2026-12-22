'use client';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-4 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="text-gray-600">कुछ गड़बड़ हो गई। कृपया दोबारा कोशिश करें।</p>
      <button type="button" className="btn-primary" onClick={reset}>Try again</button>
    </main>
  );
}
