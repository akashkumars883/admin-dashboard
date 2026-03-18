"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { useNotifications } from "@/components/providers/NotificationProvider";
import { supabase } from "@/lib/supabase";
import { ThemeToggle } from "@/app/providers";

const authConfig = {
  login: {
    title: "Sign In",
    subtitle: "Access your CRM with your Supabase account.",
    submitLabel: "Login",
    alternateLabel: "Create account",
    alternateHref: "/signup",
    alternateText: "Need an account?",
  },
  signup: {
    title: "Create Account",
    subtitle: "Set up email and password access for your CRM workspace.",
    submitLabel: "Sign up",
    alternateLabel: "Back to login",
    alternateHref: "/login",
    alternateText: "Already have an account?",
  },
};

const AuthForm = ({ mode = "login" }) => {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const { addNotification } = useNotifications();

  const config = authConfig[mode];

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      if (mode === "signup") {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
        });

        if (signUpError) {
          throw signUpError;
        }

        addNotification({
          title: "Signup successful",
          message: "Your account was created. Sign in to continue.",
          type: "success",
          source: "auth",
          link: "/login",
        });
        setSuccess("Signup successful. If email confirmation is enabled, verify your inbox before logging in.");
        router.replace("/login");
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        throw signInError;
      }

      addNotification({
        title: "Welcome back",
        message: "You have signed in successfully.",
        type: "success",
        source: "auth",
        link: "/",
      });
      router.replace("/");
      router.refresh();
    } catch (authError) {
      addNotification({
        title: mode === "signup" ? "Signup failed" : "Login failed",
        message: authError.message || "Authentication failed",
        type: "error",
        source: "auth",
      });
      setError(authError.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-[#101010] px-4 py-10">
      {/* Theme Toggle - Fixed position */}
      <div className="fixed top-4 right-4 z-50">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md rounded-3xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#171717] p-8 shadow-2xl">
        <div className="mb-8">
          <p className="text-sm uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">CRM Access</p>
          <h1 className="mt-2 text-3xl font-semibold text-gray-900 dark:text-white">{config.title}</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{config.subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="mb-2 block text-sm text-gray-700 dark:text-gray-300">Email</span>
            <input
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none transition focus:border-gray-400 dark:focus:border-white/50"
              placeholder="you@example.com"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm text-gray-700 dark:text-gray-300">Password</span>
            <input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none transition focus:border-gray-400 dark:focus:border-white/50"
              placeholder="Enter your password"
            />
          </label>

          {error ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-200">
              {error}
            </div>
          ) : null}

          {success ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-600 dark:text-emerald-200">
              {success}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gray-900 dark:bg-white px-4 py-3 text-sm font-semibold text-white dark:text-black transition hover:bg-gray-700 dark:hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Please wait..." : config.submitLabel}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
          {config.alternateText}{" "}
          <Link href={config.alternateHref} className="font-medium text-gray-900 dark:text-white hover:text-gray-700 dark:hover:text-gray-300">
            {config.alternateLabel}
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AuthForm;
