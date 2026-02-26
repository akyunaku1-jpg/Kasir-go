"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Mail,
  Phone,
  MessageCircle,
  Send,
  HelpCircle,
  BookOpen,
  ShoppingCart,
  BarChart3,
  Settings,
  AlertCircle,
} from "lucide-react";
import { useAuthStore, submitSupportTicket } from "@/store";
import { useToastStore } from "@/components/Toast";
import { cn } from "@/lib/utils";

const faqs = [
  {
    icon: BookOpen,
    q: "How do I use Kasir Go?",
    a: "Login with your account, browse the menu, add items to cart, select a payment method, and process the transaction. It's that simple!",
  },
  {
    icon: ShoppingCart,
    q: "How do I process a transaction?",
    a: "1. Add items from the menu to your cart\n2. Go to the cart and review your order\n3. Apply any voucher codes if available\n4. Select your payment method (Cash, Debit, or E-Wallet)\n5. Tap 'Pay' to complete the transaction",
  },
  {
    icon: BarChart3,
    q: "How do I view sales reports?",
    a: "Go to History from the bottom navigation, then switch to the 'Reports' tab. You can filter by date and export the report as CSV.",
  },
  {
    icon: Settings,
    q: "How do I apply a voucher or discount?",
    a: "In the cart page, you'll find a 'Apply Voucher' section. Enter the voucher code and tap 'Apply'. The discount will be calculated automatically.",
  },
  {
    icon: AlertCircle,
    q: "What if a transaction fails?",
    a: "Check your internet connection and try again. If the problem persists, go to Help & Support and submit a ticket. Our team will assist you within 24 hours.",
  },
  {
    icon: HelpCircle,
    q: "How do I enable dark mode?",
    a: "Go to Profile > Dark Mode and toggle it on. You can choose between Light, Dark, or System (follows your device setting).",
  },
];

const contacts = [
  { icon: Mail, label: "Email Support", value: "support@kasirgo.com", href: "mailto:support@kasirgo.com" },
  { icon: MessageCircle, label: "WhatsApp", value: "+62 812-3456-7890", href: "https://wa.me/6281234567890" },
  { icon: Phone, label: "Hotline", value: "021-1234-5678", href: "tel:02112345678" },
];

export default function HelpPage() {
  const router = useRouter();
  const { isLoggedIn, userId } = useAuthStore();
  const addToast = useToastStore((s) => s.addToast);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [ticketForm, setTicketForm] = useState({ subject: "", category: "general", description: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showTicketForm, setShowTicketForm] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) router.replace("/");
  }, [isLoggedIn, router]);

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !ticketForm.subject || !ticketForm.description) {
      addToast("Please fill in all fields", "error");
      return;
    }
    setIsSubmitting(true);
    const result = await submitSupportTicket(userId, ticketForm.subject, ticketForm.category, ticketForm.description);
    setIsSubmitting(false);
    if (result.success) {
      addToast("Support ticket sent. We will respond shortly.", "success");
      setTicketForm({ subject: "", category: "general", description: "" });
      setShowTicketForm(false);
    } else {
      addToast(result.error || "Failed to submit ticket", "error");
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
            <h1 className="text-lg font-extrabold text-cafe-text">Help & Support</h1>
          </div>
        </div>
      </div>

      <div className="page-content pt-3 space-y-6">
        {/* FAQ Section */}
        <section>
          <h2 className="text-sm font-bold text-cafe-text mb-3">Frequently Asked Questions</h2>
          <div className="space-y-2 stagger-children">
            {faqs.map((faq, i) => {
              const Icon = faq.icon;
              const isOpen = openFaq === i;
              return (
                <div key={i} className="card !p-0 overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left"
                  >
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Icon size={14} className="text-primary" />
                    </div>
                    <span className="flex-1 text-sm font-semibold text-cafe-text">{faq.q}</span>
                    {isOpen ? <ChevronUp size={16} className="text-cafe-muted" /> : <ChevronDown size={16} className="text-cafe-muted" />}
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-3 animate-fade-in">
                      <p className="text-xs text-cafe-muted leading-relaxed whitespace-pre-line pl-11">{faq.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Contact Section */}
        <section>
          <h2 className="text-sm font-bold text-cafe-text mb-3">Contact Us</h2>
          <div className="grid gap-2">
            {contacts.map((c) => {
              const Icon = c.icon;
              return (
                <a key={c.label} href={c.href} target="_blank" rel="noopener noreferrer" className="card flex items-center gap-3 !p-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Icon size={18} className="text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-cafe-text">{c.label}</p>
                    <p className="text-xs text-cafe-muted">{c.value}</p>
                  </div>
                </a>
              );
            })}
          </div>
        </section>

        {/* Submit Ticket */}
        <section>
          <button
            onClick={() => setShowTicketForm(!showTicketForm)}
            className={cn(
              "w-full flex items-center justify-center gap-2 text-sm font-bold",
              showTicketForm ? "btn-outline" : "btn-primary"
            )}
          >
            <Send size={16} />
            {showTicketForm ? "Cancel" : "Submit a Support Ticket"}
          </button>

          {showTicketForm && (
            <form onSubmit={handleSubmitTicket} className="mt-3 card space-y-3 animate-slide-up">
              <div>
                <label className="block text-xs font-semibold text-cafe-muted mb-1">Subject</label>
                <input
                  type="text"
                  value={ticketForm.subject}
                  onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                  placeholder="Brief description of your issue"
                  className="input-field text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-cafe-muted mb-1">Category</label>
                <select
                  value={ticketForm.category}
                  onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}
                  className="input-field text-sm"
                >
                  <option value="general">General</option>
                  <option value="bug">Bug Report</option>
                  <option value="feature">Feature Request</option>
                  <option value="complaint">Complaint</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-cafe-muted mb-1">Description</label>
                <textarea
                  value={ticketForm.description}
                  onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
                  placeholder="Describe your issue or suggestion in detail..."
                  rows={4}
                  className="input-field text-sm resize-none"
                />
              </div>
              <button type="submit" disabled={isSubmitting} className="btn-primary w-full flex items-center justify-center gap-2 text-sm">
                {isSubmitting ? (
                  <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Sending...</>
                ) : (
                  <><Send size={14} />Submit Ticket</>
                )}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
