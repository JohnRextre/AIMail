"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Info,
  Lock,
  Mail,
  Shield,
  UserCheck,
  UserCog,
} from "lucide-react";
import { FadeIn } from "@/components/ui/FadeIn";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotInfo, setShowForgotInfo] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password.trim()) {
      setError("Please enter both your work email and password.");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(trimmedEmail)) {
      setError("Please enter a valid work email address.");
      return;
    }

    setError("");
    router.push("/dashboard");
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-br from-[#14092A] via-[#1E0E3F] to-[#0F0722] text-[#14092A]">
      {/* Soft layered purple ambient glow shapes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 h-80 w-80 rounded-full bg-purple-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 -right-24 h-96 w-96 rounded-full bg-violet-600/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-400/10 blur-3xl"
      />

      {/* Top-Left Navigation */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium text-purple-200 transition-all duration-200 hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Home</span>
        </Link>
      </div>

      {/* Main Centered Content */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-[420px]">
          <FadeIn delay={0}>
            <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-lg shadow-purple-950/20">
              {/* Purple top gradient accent bar */}
              <div className="h-1.5 w-full bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF]" />

              <div className="p-6 sm:p-8">
                {/* Card Header */}
                <div className="flex flex-col items-center text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/Glossy%20Violet%20aeMAIL%20Wordmark.png"
                    alt="aeMAIL logo"
                    className="h-10 w-auto object-contain"
                  />
                  <h1 className="mt-5 text-2xl font-bold tracking-tight text-[#14092A]">
                    Sign in to aeMAIL
                  </h1>
                  <p className="mt-1.5 text-sm text-[#475569]">
                    Automated Email Outreach — FSudoLab
                  </p>
                </div>

                {/* Form */}
                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="mt-7 space-y-5"
                >
                  {error && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                    >
                      {error}
                    </div>
                  )}

                  {/* Work Email */}
                  <div>
                    <label
                      htmlFor="work-email"
                      className="block text-sm font-medium text-[#14092A]"
                    >
                      Work Email
                    </label>
                    <div className="relative mt-2">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
                      <input
                        id="work-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (error) setError("");
                        }}
                        placeholder="name@fsudolab.com"
                        className="w-full rounded-xl border border-[#E2E8F0] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#14092A] placeholder:text-[#94A3B8] transition-colors focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div>
                    <label
                      htmlFor="password"
                      className="block text-sm font-medium text-[#14092A]"
                    >
                      Password
                    </label>
                    <div className="relative mt-2">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (error) setError("");
                        }}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-[#E2E8F0] bg-white py-2.5 pl-10 pr-10 text-sm text-[#14092A] placeholder:text-[#94A3B8] transition-colors focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#475569] transition-colors hover:text-[#14092A]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Options Row */}
                  <div className="flex items-center justify-between pt-0.5">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#475569] select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded border-[#CBD5E1] text-[#5B18E6] focus:ring-purple-500"
                      />
                      <span>Remember me</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => setShowForgotInfo((prev) => !prev)}
                      className="text-xs font-semibold text-[#6D28D9] transition-colors hover:text-[#5B18E6]"
                    >
                      Forgot password?
                    </button>
                  </div>

                  {/* Inline Forgot Password Banner */}
                  {showForgotInfo && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-purple-200 bg-purple-50/80 p-3 text-xs leading-relaxed text-[#14092A]">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#6D28D9]" />
                      <span>
                        Please contact your System Administrator to reset your
                        account credentials.
                      </span>
                    </div>
                  )}

                  {/* Primary Submit Button */}
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-purple-600/25 transition-all duration-200 ease-out hover:from-[#4C12C7] hover:to-[#891EEB] hover:scale-[1.03] active:scale-[0.98] hover:shadow-lg hover:shadow-purple-600/30"
                  >
                    Sign In
                  </button>
                </form>

                {/* Access Note */}
                <div className="mt-6 border-t border-[#E2E8F0] pt-4 text-center">
                  <p className="text-xs leading-relaxed text-[#475569]">
                    For authorized FSudoLab team members only. Need access?
                    Contact your System Admin.
                  </p>
                </div>
              </div>
            </div>
          </FadeIn>

          {/* Temporary UI Demo Role Switcher */}
          <FadeIn delay={100}>
            <div className="mt-5 rounded-2xl border border-purple-200/60 bg-white/95 p-4 shadow-sm backdrop-blur-sm">
              <p className="text-center text-xs font-semibold uppercase tracking-wider text-[#475569]">
                Quick UI Preview (Demo Mode)
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <Link
                  href="/dashboard?role=employee"
                  className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-medium text-[#14092A] shadow-sm transition-all duration-200 ease-out hover:border-[#6D28D9] hover:bg-purple-50 hover:text-[#5B18E6] hover:scale-[1.03] active:scale-[0.98]"
                >
                  <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                  <span>Employee</span>
                </Link>

                <Link
                  href="/dashboard?role=owner"
                  className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-medium text-[#14092A] shadow-sm transition-all duration-200 ease-out hover:border-[#6D28D9] hover:bg-purple-50 hover:text-[#5B18E6] hover:scale-[1.03] active:scale-[0.98]"
                >
                  <Shield className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                  <span>Owner</span>
                </Link>

                <Link
                  href="/dashboard?role=admin"
                  className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-medium text-[#14092A] shadow-sm transition-all duration-200 ease-out hover:border-[#6D28D9] hover:bg-purple-50 hover:text-[#5B18E6] hover:scale-[1.03] active:scale-[0.98]"
                >
                  <UserCog className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                  <span>System Admin</span>
                </Link>
              </div>
            </div>
          </FadeIn>
        </div>
      </main>
    </div>
  );
}
