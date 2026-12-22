import Link from 'next/link';

export default function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/" className="text-sm text-primary-700 underline">← Home</Link>
      <h1 className="mt-4 text-3xl font-bold">{title}</h1>
      <p className="text-sm text-gray-500">Last updated: {updated}</p>
      <div className="mt-6 space-y-5 text-gray-700 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-gray-900 [&_ul]:list-inside [&_ul]:list-disc [&_ul]:space-y-1">
        {children}
      </div>
    </main>
  );
}
