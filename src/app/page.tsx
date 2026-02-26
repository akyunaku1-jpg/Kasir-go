"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Coffee, Zap, BarChart3, Eye, EyeOff, User, Shield, X, ArrowLeft } from "lucide-react";
import { useAuthStore, useSavedAccountsStore } from "@/store";
import { useToastStore } from "@/components/Toast";
import { SavedAccount } from "@/lib/types";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-cafe-ivory" />}>
      <LoginContent />
    </Suspense>
  );
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const skipSplash = searchParams.get("switch") === "1";

  const { isLoggedIn, login, register, switchToAccount } = useAuthStore();
  const { accounts, removeAccount } = useSavedAccountsStore();
  const addToast = useToastStore((s) => s.addToast);

  const [showSplash, setShowSplash] = useState(!skipSplash);
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<SavedAccount | null>(null);
  const [showManualLogin, setShowManualLogin] = useState(false);
  const [switchingTo, setSwitchingTo] = useState<string | null>(null);
  const [needsPassword, setNeedsPassword] = useState(false);

  useEffect(() => {
    if (isLoggedIn) { router.replace("/menu"); return; }
    if (!skipSplash) {
      const timer = setTimeout(() => setShowSplash(false), 2500);
      return () => clearTimeout(timer);
    }
  }, [isLoggedIn, router, skipSplash]);

  const handleSelectAccount = async (account: SavedAccount) => {
    // Try instant switch first (Instagram-style)
    setSwitchingTo(account.email);
    setError("");
    const result = await switchToAccount(account.email);
    setSwitchingTo(null);

    if (result.success) {
      addToast(`Welcome back, ${account.name}!`, "success");
      router.push("/menu");
    } else {
      // Token expired — fall back to password entry
      setSelectedAccount(account);
      setNeedsPassword(true);
      setForm({ name: "", email: account.email, password: "" });
      setError("Session expired. Please enter your password.");
      setIsRegister(false);
    }
  };

  const handleBackToAccounts = () => {
    setSelectedAccount(null);
    setShowManualLogin(false);
    setNeedsPassword(false);
    setForm({ name: "", email: "", password: "" });
    setError("");
  };

  const handleRemoveAccount = (e: React.MouseEvent, email: string) => {
    e.stopPropagation();
    removeAccount(email);
    if (selectedAccount?.email === email) handleBackToAccounts();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.email || !form.password) { setError("Please fill in all fields"); return; }
    if (isRegister && !form.name) { setError("Please enter your name"); return; }
    if (form.password.length < 6) { setError("Password must be at least 6 characters"); return; }

    setIsSubmitting(true);
    const result = isRegister
      ? await register(form.name, form.email, form.password)
      : await login(form.email, form.password);
    setIsSubmitting(false);

    if (result.success) {
      addToast(isRegister ? "Account created successfully!" : "Welcome back!", "success");
      router.push("/menu");
    } else {
      setError(result.error || "Something went wrong");
    }
  };

  if (showSplash) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-gradient-to-br from-primary via-primary-light to-primary-dark px-6">
        <div className="animate-bounce-slow">
          <div className="w-24 h-24 rounded-3xl bg-white/20 backdrop-blur-sm flex items-center justify-center mb-6 mx-auto shadow-lg">
            <Coffee size={48} className="text-white" strokeWidth={2} />
          </div>
        </div>
        <h1 className="text-4xl font-extrabold text-white tracking-tight mb-2 animate-fade-in">Kasir Go</h1>
        <p className="text-white/80 text-sm font-medium mb-12 animate-fade-in" style={{ animationDelay: "200ms" }}>Simple application without hassle</p>
        <div className="space-y-4 w-full max-w-[280px]">
          <div className="flex items-center gap-3 text-white/90 animate-fade-in-up" style={{ animationDelay: "400ms" }}>
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0"><Zap size={18} /></div>
            <div><p className="font-bold text-sm">Fast Service</p><p className="text-xs text-white/70">Process orders in seconds</p></div>
          </div>
          <div className="flex items-center gap-3 text-white/90 animate-fade-in-up" style={{ animationDelay: "600ms" }}>
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0"><BarChart3 size={18} /></div>
            <div><p className="font-bold text-sm">Reports in One System</p><p className="text-xs text-white/70">Transaction processing and reports</p></div>
          </div>
        </div>
        <div className="mt-12 flex gap-2">
          <div className="w-8 h-2 rounded-full bg-white" />
          <div className="w-2 h-2 rounded-full bg-white/40" />
          <div className="w-2 h-2 rounded-full bg-white/40" />
        </div>
      </div>
    );
  }

  const showAccountPicker = accounts.length > 0 && !needsPassword && !isRegister && !showManualLogin;

  return (
    <div className="min-h-dvh flex flex-col bg-cafe-ivory">
      <div className="bg-gradient-to-br from-primary via-primary-light to-primary-dark pt-12 pb-16 px-6 rounded-b-[40px] relative overflow-hidden">
        <div className="absolute top-4 right-4 w-32 h-32 rounded-full bg-white/5" />
        <div className="absolute bottom-2 left-8 w-20 h-20 rounded-full bg-white/5" />
        <div className="flex flex-col items-center relative z-10 animate-fade-in-up">
          <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center mb-4 shadow-lg">
            <Coffee size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-white">Kasir Go</h1>
          <p className="text-white/70 text-xs mt-1">Simple application without hassle</p>
        </div>
      </div>

      <div className="flex-1 px-6 -mt-8">
        <div className="card p-6 animate-slide-up">

          {/* === Saved Accounts Picker (instant switch) === */}
          {showAccountPicker && (
            <>
              <h2 className="text-xl font-bold text-cafe-text mb-1">Choose Account</h2>
              <p className="text-sm text-cafe-muted mb-4">Tap to switch instantly</p>

              <div className="space-y-2.5 mb-4">
                {accounts.map((account) => (
                  <button
                    key={account.email}
                    onClick={() => handleSelectAccount(account)}
                    disabled={!!switchingTo}
                    className="w-full flex items-center gap-3 p-3 rounded-xl border-2 border-cafe-border/50 bg-cafe-card hover:border-primary/40 hover:bg-primary/5 transition-all group disabled:opacity-60"
                  >
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <User size={18} className="text-primary" />
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-sm font-bold text-cafe-text truncate">{account.name}</p>
                      <p className="text-xs text-cafe-muted truncate">{account.email}</p>
                    </div>
                    {switchingTo === account.email ? (
                      <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin flex-shrink-0" />
                    ) : (
                      <>
                        <span className="text-[10px] font-semibold text-cafe-muted bg-secondary px-2 py-0.5 rounded-full flex items-center gap-1 flex-shrink-0">
                          <Shield size={10} />{account.role}
                        </span>
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => handleRemoveAccount(e, account.email)}
                          onKeyDown={(e) => { if (e.key === "Enter") handleRemoveAccount(e as unknown as React.MouseEvent, account.email); }}
                          className="p-1 rounded-full text-cafe-muted/50 hover:text-red-400 hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0 cursor-pointer"
                          title="Remove saved account"
                        >
                          <X size={14} />
                        </span>
                      </>
                    )}
                  </button>
                ))}
              </div>

              <div className="relative flex items-center gap-3 my-5">
                <div className="flex-1 h-px bg-cafe-border/50" />
                <span className="text-xs text-cafe-muted font-medium">or</span>
                <div className="flex-1 h-px bg-cafe-border/50" />
              </div>

              <button
                onClick={() => { setShowManualLogin(true); setIsRegister(false); setForm({ name: "", email: "", password: "" }); setError(""); }}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                Use another account
              </button>

              <p className="text-center text-sm text-cafe-muted mt-5">
                Don&apos;t have an account?{" "}
                <button onClick={() => { setIsRegister(true); setShowManualLogin(true); setError(""); setForm({ name: "", email: "", password: "" }); }} className="text-primary font-bold hover:underline">
                  Register here
                </button>
              </p>
            </>
          )}

          {/* === Login / Register Form (fallback or manual) === */}
          {!showAccountPicker && (
            <>
              {(needsPassword || showManualLogin) && accounts.length > 0 && (
                <button onClick={handleBackToAccounts} className="flex items-center gap-1 text-sm text-primary font-semibold mb-4 hover:underline">
                  <ArrowLeft size={16} /> Back to accounts
                </button>
              )}

              <h2 className="text-xl font-bold text-cafe-text mb-1">{isRegister ? "Create Account" : "Welcome Back"}</h2>
              <p className="text-sm text-cafe-muted mb-6">
                {isRegister
                  ? "Sign up to start using Kasir Go"
                  : selectedAccount
                    ? `Sign in as ${selectedAccount.name}`
                    : "Sign in to continue to Kasir Go"}
              </p>

              {selectedAccount && (
                <div className="flex items-center gap-3 p-3 mb-4 rounded-xl bg-primary/5 border border-primary/20 animate-fade-in">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <User size={18} className="text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-cafe-text truncate">{selectedAccount.name}</p>
                    <p className="text-xs text-cafe-muted truncate">{selectedAccount.email}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {isRegister && (
                  <div className="animate-fade-in-up">
                    <label className="block text-xs font-semibold text-cafe-muted mb-1.5">Full Name</label>
                    <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="John Doe" className="input-field" />
                  </div>
                )}
                {!selectedAccount && (
                  <div>
                    <label className="block text-xs font-semibold text-cafe-muted mb-1.5">Email</label>
                    <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" className="input-field" />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-cafe-muted mb-1.5">Password</label>
                  <div className="relative">
                    <input type={showPassword ? "text" : "password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Enter your password" className="input-field pr-11" autoFocus={!!selectedAccount} />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-cafe-muted hover:text-cafe-text transition-colors">
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                {error && <p className="text-red-400 text-xs font-medium bg-red-500/10 p-2.5 rounded-lg animate-fade-in">{error}</p>}
                <button type="submit" disabled={isSubmitting} className="btn-primary w-full mt-2 flex items-center justify-center gap-2">
                  {isSubmitting ? (
                    <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />{isRegister ? "Creating account..." : "Signing in..."}</>
                  ) : isRegister ? "Register" : "Login"}
                </button>
              </form>

              <p className="text-center text-sm text-cafe-muted mt-5">
                {isRegister ? "Already have an account? " : "Don't have an account? "}
                <button onClick={() => { setIsRegister(!isRegister); setSelectedAccount(null); setNeedsPassword(false); setShowManualLogin(true); setError(""); setForm({ name: "", email: "", password: "" }); }} className="text-primary font-bold hover:underline">
                  {isRegister ? "Login here" : "Register here"}
                </button>
              </p>
            </>
          )}
        </div>
      </div>

      <p className="text-center text-[10px] text-cafe-muted/60 py-4">Kasir Go v1.0 &copy; 2026</p>
    </div>
  );
}


