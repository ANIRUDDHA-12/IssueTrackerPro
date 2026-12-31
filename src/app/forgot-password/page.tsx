import type { Metadata } from "next";
import AuthForm from "@/components/AuthForm";

export const metadata: Metadata = { title: "Reset password | IssueTracker Pro" };

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const hasLinkFailed = (await searchParams).link === "failed";

  return (
    <AuthForm
      key="forgot-password"
      mode="forgotPassword"
      startError={
        hasLinkFailed
          ? "That link didn't work. It may be too old, already used, or opened in a different browser. Ask for a new one."
          : null
      }
    />
  );
}
