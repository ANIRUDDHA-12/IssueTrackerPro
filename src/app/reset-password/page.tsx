import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { createClient } from "@/utils/supabase/server";

export const metadata: Metadata = { title: "Choose a new password | IssueTracker Pro" };

export default async function ResetPasswordPage() {
  // The emailed link logs the person in on its way here (see auth/confirm).
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/forgot-password?link=failed");

  return <AuthForm key="reset-password" mode="newPassword" />;
}
