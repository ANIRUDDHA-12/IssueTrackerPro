"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { changePassword, loginUser, sendResetLink, signUpUser } from "@/app/actions/auth";

const FORMS = {
  login: {
    action: loginUser,
    heading: "Log in to your boards",
    submit: "Log in",
    submitting: "Logging in…",
    link: { href: "/signUp", text: "Create an account" },
  },
  signUp: {
    action: signUpUser,
    heading: "Create your account",
    submit: "Create account",
    submitting: "Creating account…",
    link: { href: "/login", text: "I already have an account" },
  },
  forgotPassword: {
    action: sendResetLink,
    heading: "Reset your password",
    submit: "Email me a link",
    submitting: "Sending…",
    link: { href: "/login", text: "Back to log in" },
  },
  newPassword: {
    action: changePassword,
    heading: "Choose a new password",
    submit: "Change password",
    submitting: "Changing password…",
    link: { href: "/forgot-password", text: "Ask for a new link" },
  },
};

export default function AuthForm({
  mode,
  startError = null,
}: {
  mode: keyof typeof FORMS;
  startError?: string | null;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState(startError);
  const [isPasswordShown, setIsPasswordShown] = useState(false);
  // Set once the form went through and the page stays open to say what happens next.
  const [doneWith, setDoneWith] = useState<{ email: string } | null>(null);

  const form = FORMS[mode];
  const hasEmail = mode !== "newPassword";
  const hasPassword = mode !== "forgotPassword";
  const isPasswordNew = mode !== "login";

  function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await form.action(formData).catch((reason) => {
        // A successful login arrives here as a redirect, which Next.js handles.
        unstable_rethrow(reason);
        return { error: "Couldn't reach the server. Check your connection and try again." };
      });
      if (result.error) setError(result.error);
      else setDoneWith({ email: String(formData.get("email") ?? "") });
    });
  }

  const fieldStyle =
    "h-12 w-full min-w-0 rounded-lg border border-[#6B858C] px-3.5 font-normal placeholder:text-[#546E76] focus:outline-2 focus:outline-[#17505C]";
  const linkStyle = "flex h-11 w-fit items-center rounded-lg px-3 font-semibold text-[#17505C] hover:bg-[#E6EDEF]";

  return (
    <div className="grid flex-1 place-items-center bg-[#17505C] px-5 py-8 text-[#12262B]">
      <main className="w-full max-w-110 rounded-[14px] bg-white p-6 sm:p-8">
        <Link href="/" className="mb-2 flex h-11 w-fit items-center font-bold text-[#17505C]">
          IssueTracker Pro
        </Link>

        {doneWith ? (
          <DoneMessage mode={mode} email={doneWith.email} />
        ) : (
          <>
            <h1 className="mb-6 text-3xl font-bold leading-tight">{form.heading}</h1>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {error && (
                <p role="alert" className="rounded-lg bg-[#FBDDD6] px-3.5 py-3 font-medium text-[#7F2114]">
                  {error}
                </p>
              )}
              {mode === "forgotPassword" && <p>Enter your email and we&apos;ll send you a link to choose a new one.</p>}
              {hasEmail && (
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
              )}
              {hasPassword && (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="password" className="font-semibold">
                    {mode === "newPassword" ? "New password" : "Password"}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="password"
                      type={isPasswordShown ? "text" : "password"}
                      name="password"
                      autoComplete={isPasswordNew ? "new-password" : "current-password"}
                      required
                      minLength={isPasswordNew ? 6 : undefined}
                      aria-describedby={isPasswordNew ? "password-hint" : undefined}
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
                  {isPasswordNew && (
                    <p id="password-hint" className="text-[#48626A]">
                      Use at least 6 characters.
                    </p>
                  )}
                  {mode === "login" && (
                    <Link href="/forgot-password" className={`${linkStyle} -mb-2 -ml-3`}>
                      Forgot password?
                    </Link>
                  )}
                </div>
              )}
              <button
                type="submit"
                disabled={isPending}
                className="h-12 cursor-pointer rounded-lg bg-[#F2B134] font-bold hover:bg-[#FFC44D] disabled:cursor-wait disabled:opacity-70"
              >
                {isPending ? form.submitting : form.submit}
              </button>
            </form>
            <Link href={form.link.href} className={`${linkStyle} mx-auto mt-3`}>
              {form.link.text}
            </Link>
          </>
        )}
      </main>
    </div>
  );
}

function DoneMessage({ mode, email }: { mode: keyof typeof FORMS; email: string }) {
  const isPasswordChanged = mode === "newPassword";
  return (
    <div role="status">
      <h1 className="mb-3 text-3xl font-bold leading-tight">
        {isPasswordChanged ? "Password changed" : "Check your email"}
      </h1>
      <p className="wrap-break-word">
        {isPasswordChanged ? (
          "You're logged in. Use your new password next time."
        ) : mode === "forgotPassword" ? (
          // Doesn't say whether the account exists, so nobody can use this to look people up.
          <>
            If <strong>{email}</strong>
            {" has an account, we've sent it a link. Open it in this browser to choose a new password."}
          </>
        ) : (
          <>
            Open the link we sent to <strong>{email}</strong>, then log in.
          </>
        )}
      </p>
      <Link
        href={isPasswordChanged ? "/dashboard" : "/login"}
        className="mt-6 grid h-12 place-items-center rounded-lg bg-[#F2B134] font-bold hover:bg-[#FFC44D]"
      >
        {isPasswordChanged ? "Go to your boards" : "Go to log in"}
      </Link>
    </div>
  );
}
