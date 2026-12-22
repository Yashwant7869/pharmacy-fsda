import Link from 'next/link';
import { Building2, FileSpreadsheet, Globe, Languages, QrCode, ShieldCheck, Store } from 'lucide-react';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Public Compliance Page',
    text: 'Drug licence, registered pharmacist aur latest stock status bina login ke dekha ja sakta hai.',
  },
  {
    icon: Globe,
    title: 'Subdomain & Custom Domain',
    text: 'Har pharmacy ko apna web address, ya hospital ke liye dedicated domain (jaise rx.hospital.com).',
  },
  {
    icon: FileSpreadsheet,
    title: 'Excel Import (Marg / Vyapar / Busy)',
    text: 'Apne billing software ki Excel file se stock update karein. Column mapping save ho jaati hai.',
  },
  { icon: QrCode, title: 'QR Poster PDF', text: 'Counter par lagane ke liye printable A4/A5 Hindi + English QR poster.' },
  { icon: Building2, title: 'Hospital PTR / PTC', text: 'Hospital pharmacies ke liye generic name, PTR aur PTC columns.' },
  { icon: Languages, title: 'Hindi & English', text: 'Public page aur dashboard dono bhashaon mein.' },
];

const STEPS = [
  { title: 'Onboard', text: 'Hamari team aapki pharmacy ke licence aur pharmacist details set up karti hai.' },
  { title: 'Upload stock', text: 'Excel import ya manual entry se har hafte stock update karein.' },
  { title: 'Display QR', text: 'Customer ya Drug Inspector QR scan karke details dekh sakte hain.' },
];

const PLANS = [
  {
    name: 'Subdomain Plan',
    price: '₹499',
    features: ['Your own subdomain', 'Public compliance page', 'QR code poster', 'Excel import', 'Stock management'],
  },
  {
    name: 'Dedicated Domain Plan',
    price: '₹2,999',
    features: ['Custom domain (rx.yourhospital.com)', 'Everything in Subdomain plan', 'Hospital pricing (PTR/PTC)', 'Priority support'],
  },
];

export default function HomePage() {
  return (
    <div className="bg-white">
      <nav className="border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <span className="flex items-center gap-2 font-bold">
            <ShieldCheck className="h-7 w-7 text-primary-600" aria-hidden /> UP FSDA Compliance
          </span>
          <Link href="/admin/login" className="btn-primary text-sm">Pharmacy Login</Link>
        </div>
      </nav>

      <section className="bg-gradient-to-b from-primary-50 to-white px-4 py-16 text-center sm:py-24">
        <p className="mx-auto mb-4 inline-block rounded-full bg-emerald-50 px-4 py-1 text-sm font-medium text-emerald-700">
          UP FSDA Circular FSDA/OC/2026-27/3208
        </p>
        <h1 className="text-4xl font-bold text-gray-900 sm:text-5xl">
          Pharmacy compliance <span className="text-primary-600">website</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-gray-600">
          Har retail aur hospital pharmacy ke liye public compliance page, counter QR poster aur Excel se stock update.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/admin/login" className="btn-primary">
            <Store className="h-5 w-5" aria-hidden /> Pharmacy Dashboard
          </Link>
          <a href="#plans" className="btn-secondary">Plans</a>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="mb-8 text-center text-2xl font-bold">What you get</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card">
              <Icon className="mb-3 h-8 w-8 text-primary-600" aria-hidden />
              <h3 className="mb-1 font-semibold">{title}</h3>
              <p className="text-sm text-gray-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-gray-50 px-4 py-16">
        <h2 className="mb-8 text-center text-2xl font-bold">How it works</h2>
        <ol className="mx-auto grid max-w-4xl gap-6 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="text-center">
              <span className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-primary-600 font-bold text-white">
                {i + 1}
              </span>
              <h3 className="font-semibold">{step.title}</h3>
              <p className="text-sm text-gray-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="plans" className="mx-auto max-w-4xl px-4 py-16">
        <h2 className="mb-8 text-center text-2xl font-bold">Simple pricing</h2>
        <div className="grid gap-6 sm:grid-cols-2">
          {PLANS.map((plan) => (
            <div key={plan.name} className="card">
              <h3 className="font-semibold">{plan.name}</h3>
              <p className="my-3 text-3xl font-bold">
                {plan.price}<span className="text-base font-normal text-gray-500">/year</span>
              </p>
              <ul className="space-y-1 text-sm text-gray-600">
                {plan.features.map((f) => (
                  <li key={f}>✓ {f}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-gray-500">
          To get started, email <a href="mailto:websyntics@gmail.com" className="underline">websyntics@gmail.com</a>
        </p>
      </section>

      <footer className="border-t px-4 py-8 text-center text-sm text-gray-500">
        <p>Built by Websyntics Solution · websyntics@gmail.com</p>
        <p className="mt-2 space-x-4">
          <Link href="/privacy" className="underline">Privacy</Link>
          <Link href="/terms" className="underline">Terms</Link>
        </p>
        <p className="mt-2 text-xs">Not affiliated with UP FSDA or any government body.</p>
      </footer>
    </div>
  );
}
