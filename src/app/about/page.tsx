"use client";

import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Coffee,
  Globe,
  Mail,
  Shield,
  FileText,
  Heart,
  Star,
  Share2,
  ExternalLink,
} from "lucide-react";

export default function AboutPage() {
  const router = useRouter();

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({
        title: "Kasir Go",
        text: "Simple POS for Cafe - Fast service, transaction processing and reports in one system.",
        url: window.location.origin,
      });
    }
  };

  return (
    <div className="min-h-dvh bg-cafe-ivory">
      <div className="sticky-header">
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-center gap-3">
            <button onClick={() => router.back()} className="w-9 h-9 flex items-center justify-center rounded-full bg-secondary hover:bg-secondary-dark transition-colors">
              <ArrowLeft size={18} />
            </button>
            <h1 className="text-lg font-extrabold text-cafe-text">About Kasir Go</h1>
          </div>
        </div>
      </div>

      <div className="page-content pt-3 space-y-6">
        {/* Hero */}
        <div className="flex flex-col items-center py-6 animate-fade-in-up">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center shadow-lg mb-4">
            <Coffee size={40} className="text-white" />
          </div>
          <h2 className="text-2xl font-extrabold text-cafe-text">Kasir Go</h2>
          <p className="text-sm text-cafe-muted mt-1">Simple application without hassle</p>
          <span className="badge bg-primary/10 text-primary mt-2">v1.0.0</span>
        </div>

        {/* App Description */}
        <div className="card animate-fade-in-up" style={{ animationDelay: "100ms" }}>
          <p className="text-sm text-cafe-muted leading-relaxed">
            Kasir Go is a modern Point of Sale application designed specifically for cafes. 
            It enables cashiers to work quickly and comfortably with a warm, cozy design that 
            reflects the cafe atmosphere. Process orders in seconds, manage transactions, 
            and generate reports all in one system.
          </p>
        </div>

        {/* Developer Info */}
        <section>
          <h3 className="text-sm font-bold text-cafe-text mb-3">Developer</h3>
          <div className="card space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Coffee size={18} className="text-primary" />
              </div>
              <div>
                <p className="text-sm font-bold text-cafe-text">Kasir Go Team</p>
                <p className="text-xs text-cafe-muted">Crafted with care for cafes</p>
              </div>
            </div>
            <div className="space-y-2 pt-2 border-t border-cafe-border/50">
              <a href="https://www.kasirgo.com" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-cafe-muted hover:text-primary transition-colors">
                <Globe size={14} /> www.kasirgo.com
              </a>
              <a href="mailto:info@kasirgo.com" className="flex items-center gap-2 text-sm text-cafe-muted hover:text-primary transition-colors">
                <Mail size={14} /> info@kasirgo.com
              </a>
            </div>
          </div>
        </section>

        {/* Legal */}
        <section>
          <h3 className="text-sm font-bold text-cafe-text mb-3">Legal & Privacy</h3>
          <div className="card !p-0 overflow-hidden">
            {[
              { icon: FileText, label: "Terms of Service" },
              { icon: Shield, label: "Privacy Policy" },
              { icon: FileText, label: "License Agreement" },
            ].map(({ icon: Icon, label }, i, arr) => (
              <button
                key={label}
                className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-secondary/50 transition-colors ${
                  i < arr.length - 1 ? "border-b border-cafe-border/30" : ""
                }`}
              >
                <Icon size={16} className="text-cafe-muted" />
                <span className="flex-1 text-sm font-medium text-cafe-text text-left">{label}</span>
                <ExternalLink size={14} className="text-cafe-muted" />
              </button>
            ))}
          </div>
        </section>

        {/* What's New */}
        <section>
          <h3 className="text-sm font-bold text-cafe-text mb-3">What&apos;s New in v1.0</h3>
          <div className="card">
            <ul className="space-y-2 text-sm text-cafe-muted">
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                Complete POS system with menu management
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                Voucher & discount system with code validation
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                Automatic 10% tax calculation
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                Dark mode for comfortable viewing
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                Transaction history & reports with CSV export
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                Real-time notifications system
              </li>
            </ul>
          </div>
        </section>

        {/* Actions */}
        <div className="space-y-2">
          <button className="btn-outline w-full flex items-center justify-center gap-2 text-sm">
            <Star size={16} /> Rate Kasir Go
          </button>
          <button onClick={handleShare} className="btn-outline w-full flex items-center justify-center gap-2 text-sm">
            <Share2 size={16} /> Share with Friends
          </button>
        </div>

        {/* Credits */}
        <div className="text-center py-4">
          <p className="text-xs text-cafe-muted/60 flex items-center justify-center gap-1">
            Made with <Heart size={12} className="text-red-400 fill-red-400" /> for cafes everywhere
          </p>
          <p className="text-[10px] text-cafe-muted/40 mt-1">
            Kasir Go v1.0 &copy; 2026. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
