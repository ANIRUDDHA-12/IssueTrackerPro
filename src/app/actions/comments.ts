"use server"

import { createClient } from "@/utils/supabase/server"
import { revalidatePath } from "next/cache"

export async function addComment(issueId: string, content: string) {
    const supabase = await createClient()

    const { data, error: authError } = await supabase.auth.getUser()
    if (authError || !data.user) {
        return { success: false, error: "Please log in again." }
    }

    const { error } = await supabase
        .from("comments")
        .insert({ issue_id: issueId, content, user_id: data.user.id })

    if (error) {
        return { success: false, error: error.message }
    }

    revalidatePath("/dashboard", "layout")
    return { success: true }
}
