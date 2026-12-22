import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-4 text-center">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="text-gray-600">पेज नहीं मिला</p>
      <Link href="/" className="btn-primary">Home</Link>
    </main>
  );
}
