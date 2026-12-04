"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useXico } from "@/context/XicoContext";
import { Input } from "./ui/Input";

export function LoginScreen() {
  const router = useRouter();
  const { user, login, error } = useXico();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [loginError, setLoginError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) router.replace("/");
  }, [router, user]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8f9fb] px-4 py-8">
      <form
        noValidate
        onSubmit={async (event) => {
          event.preventDefault();
          setLoginError("");

          const trimmedEmail = email.trim();
          const nextEmailError = !trimmedEmail
            ? "Email is required."
            : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
              ? ""
              : "Enter a valid email address.";
          const nextPasswordError = password ? "" : "Password is required.";
          setEmailError(nextEmailError);
          setPasswordError(nextPasswordError);
          if (nextEmailError || nextPasswordError) return;

          setSubmitting(true);
          try {
            await login(trimmedEmail, password);
          } catch (err) {
            setLoginError(
              err instanceof Error ? err.message : "Unable to sign in.",
            );
          } finally {
            setSubmitting(false);
          }
        }}
        className="w-full max-w-md rounded-2xl border border-[#e6dfe3] bg-white p-8 shadow-sm"
      >
        <div className="mb-7 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#edd0dc] bg-[#fdf2f6] text-lg font-black text-[#6b1d3a]">
            X
          </div>
          <div>
            <div className="font-bold tracking-wide text-[#1f161a]">XICO</div>
            <div className="text-xs text-[#76626b]">Business Manager</div>
          </div>
        </div>
        <h1 className="text-2xl font-bold text-[#1f161a]">Welcome back</h1>
        <p className="mb-6 mt-1 text-sm text-[#76626b]">
          Sign in to manage your business.
        </p>
        <div className="space-y-4">
          <Input
            id="login-email"
            type="email"
            label="Email"
            autoComplete="username"
            required
            error={emailError}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setEmailError("");
              setLoginError("");
            }}
          />
          <Input
            id="login-password"
            type={showPassword ? "text" : "password"}
            label="Password"
            autoComplete="current-password"
            required
            error={passwordError}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setPasswordError("");
              setLoginError("");
            }}
            rightAddon={
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="rounded p-1 text-[#76626b] hover:text-[#6b1d3a]"
              >
                <svg
                  aria-hidden="true"
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
                  <circle cx="12" cy="12" r="2.5" />
                  {!showPassword && <path d="m3 3 18 18" />}
                </svg>
              </button>
            }
          />
        </div>
        {(loginError || error) && (
          <p role="alert" className="mt-4 text-sm font-medium text-rose-700">
            {loginError || error}
          </p>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="mt-6 h-10 w-full rounded-lg bg-[#6b1d3a] text-sm font-bold text-white transition-colors hover:bg-[#53152c] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </div>
  );
}
