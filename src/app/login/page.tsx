import type { Metadata } from "next";
import AuthForm from "@/components/AuthForm";

export const metadata: Metadata = { title: "Log in | IssueTracker Pro" };

export default function LoginPage() {
  return <AuthForm key="login" isNew={false} />;
}
