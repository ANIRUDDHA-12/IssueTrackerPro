"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { loginUser, signUpUser } from "@/app/actions/auth";

export default function AuthForm({ isNew }: { isNew: boolean }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [isPasswordShown, setIsPasswordShown] = useState(false);
  // Set when the account still has to be confirmed by email.
  const [sentTo, setSentTo] = useState<string | null>(null);

  function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await (isNew ? signUpUser : loginUser)(formData).catch((reason) => {
        // A successful login arrives here as a redirect, which Next.js handles.
        unstable_rethrow(reason);
        return { error: "Couldn't reach the server. Check your connection and try again." };
      });
      if (result.error) setError(result.error);
      else setSentTo(String(formData.get("email")));
    });
  }

  const fieldStyle =
    "h-12 w-full min-w-0 rounded-lg border border-[#6B858C] px-3.5 font-normal placeholder:text-[#546E76] focus:outline-2 focus:outline-[#17505C]";

  return (
    <div className="grid flex-1 place-items-center bg-[#17505C] px-5 py-8 text-[#12262B]">
      <main className="w-full max-w-110 rounded-[14px] bg-white p-6 sm:p-8">
        <Link href="/" className="mb-2 flex h-11 w-fit items-center font-bold text-[#17505C]">
          IssueTracker Pro
        </Link>

        {sentTo ? (
          <div role="status">
            <h1 className="mb-3 text-3xl font-bold leading-tight">Check your email</h1>
            <p className="wrap-break-word">
              Open the link we sent to <strong>{sentTo}</strong>, then log in.
            </p>
            <Link
              href="/login"
              className="mt-6 grid h-12 place-items-center rounded-lg bg-[#F2B134] font-bold hover:bg-[#FFC44D]"
            >
              Go to log in
            </Link>
          </div>
        ) : (
          <>
            <h1 className="mb-6 text-3xl font-bold leading-tight">
              {isNew ? "Create your account" : "Log in to your boards"}
            </h1>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {error && (
                <p role="alert" className="rounded-lg bg-[#FBDDD6] px-3.5 py-3 font-medium text-[#7F2114]">
                  {error}
                </p>
              )}
              <label className="flex flex-col gap-1.5 font-semibold">
                Email
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  className={fieldStyle}
                />
              </label>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="password" className="font-semibold">
                  Password
                </label>
                <div className="flex gap-2">
                  <input
                    id="password"
                    type={isPasswordShown ? "text" : "password"}
                    name="password"
                    autoComplete={isNew ? "new-password" : "current-password"}
                    required
                    minLength={isNew ? 6 : undefined}
                    aria-describedby={isNew ? "password-hint" : undefined}
                    className={fieldStyle}
                  />
                  <button
                    type="button"
                    aria-label={isPasswordShown ? "Hide password" : "Show password"}
                    onClick={() => setIsPasswordShown(!isPasswordShown)}
                    className="h-12 w-18 shrink-0 cursor-pointer rounded-lg border border-[#6B858C] font-semibold text-[#17505C] hover:bg-[#E6EDEF]"
                  >
                    {isPasswordShown ? "Hide" : "Show"}
                  </button>
                </div>
                {isNew && (
                  <p id="password-hint" className="text-[#48626A]">
                    Use at least 6 characters.
                  </p>
                )}
              </div>
              <button
                type="submit"
                disabled={isPending}
                className="h-12 cursor-pointer rounded-lg bg-[#F2B134] font-bold hover:bg-[#FFC44D] disabled:cursor-wait disabled:opacity-70"
              >
                {isNew
                  ? isPending ? "Creating account…" : "Create account"
                  : isPending ? "Logging in…" : "Log in"}
              </button>
            </form>
            <Link
              href={isNew ? "/login" : "/signUp"}
              className="mx-auto mt-3 flex h-11 w-fit items-center rounded-lg px-3 font-semibold text-[#17505C] hover:bg-[#E6EDEF]"
            >
              {isNew ? "I already have an account" : "Create an account"}
            </Link>
          </>
        )}
      </main>
    </div>
  );
}
