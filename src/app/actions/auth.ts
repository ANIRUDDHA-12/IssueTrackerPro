"use server"

import { createClient } from "../../utils/supabase/server"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

type AuthResult = { error?: string }

function readForm(formData: FormData) {
    return {
        email: String(formData.get("email") ?? "").trim(),
        password: String(formData.get("password") ?? ""),
    }
}

function describeAuthError({ code, message }: { code?: string; message: string }) {
    switch (code) {
        case "invalid_credentials":
            return "That email and password don't match. Check both and try again."
        case "email_not_confirmed":
            return "Your email isn't confirmed yet. Open the link we sent you, then log in."
        case "user_already_exists":
            return "There's already an account with this email. Log in instead."
        case "over_request_rate_limit":
        case "over_email_send_rate_limit":
            return "Too many tries. Wait a few minutes, then try again."
        case "same_password":
            return "That's already your password. Choose a different one."
        case "email_address_not_authorized":
            return "This app can't send email to that address yet. Ask whoever runs it to set up email sending."
        default:
            return message
    }
}

export async function loginUser(formData: FormData): Promise<AuthResult> {
    const supabase = await createClient()

    const { error } = await supabase.auth.signInWithPassword(readForm(formData))
    if (error) return { error: describeAuthError(error) }

    redirect("/dashboard")
}

/** Returns without an error when the new account must be confirmed by email first. */
export async function signUpUser(formData: FormData): Promise<AuthResult> {
    const supabase = await createClient()

    const { data, error } = await supabase.auth.signUp(readForm(formData))
    if (error) return { error: describeAuthError(error) }
    if (!data.session) return {}

    redirect("/dashboard")
}

/** Succeeds even when no account has this email, so it can't be used to look people up. */
export async function sendResetLink(formData: FormData): Promise<AuthResult> {
    const supabase = await createClient()
    // Supabase only follows this address if it's on the project's list of redirect URLs.
    const origin = (await headers()).get("origin")

    const { error } = await supabase.auth.resetPasswordForEmail(readForm(formData).email, {
        redirectTo: `${origin}/auth/confirm`,
    })
    if (error) return { error: describeAuthError(error) }
    return {}
}

export async function changePassword(formData: FormData): Promise<AuthResult> {
    const supabase = await createClient()

    const { data } = await supabase.auth.getUser()
    if (!data.user) return { error: "Your reset link has run out. Ask for a new one below." }

    const { error } = await supabase.auth.updateUser({ password: readForm(formData).password })
    if (error) return { error: describeAuthError(error) }
    return {}
}

export async function logoutUser() {
    const supabase = await createClient()

    const { error } = await supabase.auth.signOut()
    if (error) return { error: error.message }

    redirect("/login")
}
