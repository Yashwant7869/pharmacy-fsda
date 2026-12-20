'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Shield, Building2, QrCode, FileSpreadsheet, Globe, Zap } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Navigation */}
      <nav className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <Shield className="h-8 w-8 text-primary-600" />
              <span className="text-xl font-bold text-gray-900">UP FSDA Compliance</span>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/admin/login" className="btn-secondary text-sm">
                Pharmacy Login
              </Link>
              <Link href="/superadmin/login" className="btn-primary text-sm">
                Admin Panel
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-800 rounded-full px-4 py-1.5 text-sm font-medium mb-6">
            <span className="w-2 h-2 bg-blue-600 rounded-full animate-pulse" />
            Circular: FSDA/OC/2026-27/3208
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 mb-6">
            UP FSDA Pharmacy
            <br />
            <span className="text-primary-600">Compliance Portal</span>
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
            Har retail aur hospital pharmacy ke liye ₹0/month hosting cost par scalable, 
            multi-tenant compliance website. Auto QR code, Excel import, aur public verification page.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/admin/login" className="btn-primary text-lg px-8 py-3">
              <Building2 className="h-5 w-5" />
              Pharmacy Dashboard
            </Link>
            <a href="#features" className="btn-secondary text-lg px-8 py-3">
              Learn More
            </a>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
          Key Features for UP FSDA Compliance
        </h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          <FeatureCard
            icon={<Globe className="h-8 w-8 text-primary-600" />}
            title="Subdomain & Custom Domain"
            description="Har pharmacy ko free subdomain (sharma.yourdomain.com) ya dedicated custom domain (rx.hospital.com) milega."
          />
          <FeatureCard
            icon={<FileSpreadsheet className="h-8 w-8 text-green-600" />}
            title="Excel Import (Marg/Vyapar/Busy)"
            description="1-click mein Marg ERP, Vyapar, ya Busy Excel se stock data import karein. Column mapping save ho jayega."
          />
          <FeatureCard
            icon={<QrCode className="h-8 w-8 text-purple-600" />}
            title="Auto QR Poster PDF"
            description="Counter par lagane ke liye 1-click printable A4/A5 QR poster generate karein."
          />
          <FeatureCard
            icon={<Shield className="h-8 w-8 text-emerald-600" />}
            title="Public Compliance Page"
            description="Bina login ke koi bhi Drug Licence, Pharmacist details, aur live stock status verify kar sakta hai."
          />
          <FeatureCard
            icon={<Zap className="h-8 w-8 text-orange-600" />}
            title="₹0 Hosting Cost"
            description="Cloudflare Pages, D1, R2 — sab free tier par chalega. Unlimited bandwidth with zero egress cost."
          />
          <FeatureCard
            icon={<Building2 className="h-8 w-8 text-red-600" />}
            title="Hospital PTR/PTC Support"
            description="Hospital pharmacies ke liye PTR (Price to Retailer) aur PTC (Price to Consumer) columns."
          />
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white py-20 border-t">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            How It Works
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <StepCard
              step="1"
              title="Onboard"
              description="Super Admin pharmacy ko onboard karega aur subdomain assign karega. Hospital ke liye custom domain setup."
            />
            <StepCard
              step="2"
              title="Upload Stock"
              description="Pharmacy owner Excel import ya manual entry se apna stock update karega. Weekly update mandatory."
            />
            <StepCard
              step="3"
              title="Verify"
              description="Drug Inspector ya customer QR scan karke public compliance page par sab verify kar sakta hai."
            />
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
          Simple Pricing
        </h2>
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <div className="card border-2 border-primary-200 relative overflow-hidden">
            <div className="absolute top-4 right-4 bg-primary-100 text-primary-800 text-xs font-bold px-2 py-1 rounded">
              POPULAR
            </div>
            <h3 className="text-xl font-bold mb-2">Subdomain Plan</h3>
            <p className="text-4xl font-bold text-primary-600 mb-4">
              ₹499<span className="text-sm font-normal text-gray-500">/year</span>
            </p>
            <ul className="space-y-2 text-gray-600">
              <li className="flex items-center gap-2">✓ Free subdomain (shop.yourdomain.com)</li>
              <li className="flex items-center gap-2">✓ Public compliance page</li>
              <li className="flex items-center gap-2">✓ QR Code poster</li>
              <li className="flex items-center gap-2">✓ Excel import (Marg/Vyapar)</li>
              <li className="flex items-center gap-2">✓ Stock management</li>
            </ul>
          </div>
          <div className="card border-2 border-emerald-200 relative overflow-hidden">
            <div className="absolute top-4 right-4 bg-emerald-100 text-emerald-800 text-xs font-bold px-2 py-1 rounded">
              PREMIUM
            </div>
            <h3 className="text-xl font-bold mb-2">Dedicated Domain Plan</h3>
            <p className="text-4xl font-bold text-emerald-600 mb-4">
              ₹2,999<span className="text-sm font-normal text-gray-500">/year</span>
            </p>
            <ul className="space-y-2 text-gray-600">
              <li className="flex items-center gap-2">✓ Custom domain (rx.yourhospital.com)</li>
              <li className="flex items-center gap-2">✓ Everything in Subdomain plan</li>
              <li className="flex items-center gap-2">✓ PTR/PTC (Hospital pricing)</li>
              <li className="flex items-center gap-2">✓ Priority support</li>
              <li className="flex items-center gap-2">✓ Custom branding</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary-400" />
              <span className="text-lg font-semibold">UP FSDA Compliance Portal</span>
            </div>
            <p className="text-gray-400 text-sm">
              Built by Websyntics Solution | websyntics@gmail.com
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="card hover:shadow-md transition-shadow duration-200">
      <div className="mb-4">{icon}</div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 text-sm leading-relaxed">{description}</p>
    </div>
  );
}

function StepCard({ step, title, description }: { step: string; title: string; description: string }) {
  return (
    <div className="text-center">
      <div className="w-12 h-12 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
        {step}
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 text-sm">{description}</p>
    </div>
  );
}
