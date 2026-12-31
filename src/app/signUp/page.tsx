import type { Metadata } from "next";
import AuthForm from "@/components/AuthForm";

export const metadata: Metadata = { title: "Create account | IssueTracker Pro" };

export default function SignUpPage() {
  return <AuthForm key="signup" mode="signUp" />;
}
