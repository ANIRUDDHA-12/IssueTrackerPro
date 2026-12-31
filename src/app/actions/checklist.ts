"use server"

import { createClient } from "@/utils/supabase/server"
import { revalidatePath } from "next/cache"
import type { ChecklistItem } from "@/lib/board"

async function getSignedInClient() {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.getUser()
    return error || !data.user ? null : supabase
}

export async function addChecklistItem(
    issueId: string,
    text: string
): Promise<{ success: boolean; error?: string; item?: ChecklistItem }> {
    const supabase = await getSignedInClient()
    if (!supabase) return { success: false, error: "Please log in again." }

    const cleanText = String(text).trim()
    if (!cleanText) return { success: false, error: "Write the item first." }
    if (cleanText.length > 500) return { success: false, error: "Keep it under 500 characters." }

    const { data, error } = await supabase
        .from("checklist_items")
        .insert({ issue_id: issueId, text: cleanText })
        .select("id, text, is_done, created_at")
        .single()

    if (error) return { success: false, error: error.message }

    revalidatePath("/dashboard", "layout")
    return { success: true, item: data }
}

export async function setChecklistItemDone(itemId: string, isDone: boolean) {
    const supabase = await getSignedInClient()
    if (!supabase) return { success: false, error: "Please log in again." }

    const { data, error } = await supabase
        .from("checklist_items")
        .update({ is_done: isDone === true })
        .eq("id", itemId)
        .select("id")

    if (error) return { success: false, error: error.message }
    // No error and no row: someone removed it, or access rules blocked the change.
    if (data.length === 0) return { success: false, error: "That item is gone or you can't change it." }

    revalidatePath("/dashboard", "layout")
    return { success: true }
}

export async function deleteChecklistItem(itemId: string) {
    const supabase = await getSignedInClient()
    if (!supabase) return { success: false, error: "Please log in again." }

    const { data, error } = await supabase
        .from("checklist_items")
        .delete()
        .eq("id", itemId)
        .select("id")

    if (error) return { success: false, error: error.message }
    if (data.length === 0) return { success: false, error: "That item is gone or you can't change it." }

    revalidatePath("/dashboard", "layout")
    return { success: true }
}
