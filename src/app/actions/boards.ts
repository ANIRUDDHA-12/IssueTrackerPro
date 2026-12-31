"use server"

import { createClient } from "@/utils/supabase/server"
import { revalidatePath } from "next/cache"
import { cleanName, isBoardColor } from "@/lib/board"

type Result = { success: boolean; error?: string }

const LOGGED_OUT = { success: false, error: "Please log in again." }
const BAD_NAME = { success: false, error: "Use a name of 1 to 100 characters." }

async function getSignedInClient() {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.getUser()
    return error || !data.user ? null : supabase
}

export async function createBoard(name: string, color: string): Promise<Result & { id?: string }> {
    const supabase = await getSignedInClient()
    if (!supabase) return LOGGED_OUT

    const boardName = cleanName(name)
    if (!boardName) return BAD_NAME
    if (!isBoardColor(color)) return { success: false, error: "That colour isn't available." }

    // The database adds the four starting lists.
    const { data, error } = await supabase
        .from("boards")
        .insert({ name: boardName, color })
        .select("id")
        .single()

    if (error) return { success: false, error: error.message }

    revalidatePath("/dashboard", "layout")
    return { success: true, id: data.id }
}

export async function updateBoard(boardId: string, change: { name?: string; color?: string }): Promise<Result> {
    const supabase = await getSignedInClient()
    if (!supabase) return LOGGED_OUT

    const fields: { name?: string; color?: string } = {}
    if (change.name !== undefined) {
        const name = cleanName(change.name)
        if (!name) return BAD_NAME
        fields.name = name
    }
    if (change.color !== undefined) {
        if (!isBoardColor(change.color)) return { success: false, error: "That colour isn't available." }
        fields.color = change.color
    }

    const { data, error } = await supabase.from("boards").update(fields).eq("id", boardId).select("id")

    if (error) return { success: false, error: error.message }
    if (data.length === 0) return { success: false, error: "Someone deleted this board." }

    revalidatePath("/dashboard", "layout")
    return { success: true }
}

export async function deleteBoard(boardId: string): Promise<Result> {
    const supabase = await getSignedInClient()
    if (!supabase) return LOGGED_OUT

    const { error } = await supabase.from("boards").delete().eq("id", boardId)

    // 23503: the database refuses because cards still belong to it.
    if (error?.code === "23503") {
        return { success: false, error: "It still has cards. Move them to another board first." }
    }
    if (error) return { success: false, error: error.message }

    return { success: true }
}

export async function addList(boardId: string, name: string, position: number): Promise<Result> {
    const supabase = await getSignedInClient()
    if (!supabase) return LOGGED_OUT

    const listName = cleanName(name)
    if (!listName) return BAD_NAME
    if (!Number.isFinite(position)) return { success: false, error: "That position isn't valid." }

    const { error } = await supabase.from("lists").insert({ board_id: boardId, name: listName, position })

    if (error?.code === "23503") return { success: false, error: "Someone deleted this board." }
    if (error) return { success: false, error: error.message }

    revalidatePath("/dashboard", "layout")
    return { success: true }
}

export async function updateList(
    listId: string,
    change: { name?: string; position?: number; status?: string }
): Promise<Result> {
    const supabase = await getSignedInClient()
    if (!supabase) return LOGGED_OUT

    const fields: { name?: string; position?: number; status?: string } = {}
    if (change.name !== undefined) {
        const name = cleanName(change.name)
        if (!name) return BAD_NAME
        fields.name = name
    }
    if (change.position !== undefined) {
        if (!Number.isFinite(change.position)) return { success: false, error: "That position isn't valid." }
        fields.position = change.position
    }
    if (change.status !== undefined) {
        if (change.status !== "OPEN" && change.status !== "DONE") {
            return { success: false, error: "That list type isn't valid." }
        }
        fields.status = change.status
    }

    const { data, error } = await supabase.from("lists").update(fields).eq("id", listId).select("id")

    if (error) return { success: false, error: error.message }
    if (data.length === 0) return { success: false, error: "Someone deleted this list." }

    revalidatePath("/dashboard", "layout")
    return { success: true }
}

export async function deleteList(listId: string): Promise<Result> {
    const supabase = await getSignedInClient()
    if (!supabase) return LOGGED_OUT

    const { error } = await supabase.from("lists").delete().eq("id", listId)

    if (error?.code === "23503") {
        return { success: false, error: "It still has cards. Move them to another list first." }
    }
    if (error) return { success: false, error: error.message }

    revalidatePath("/dashboard", "layout")
    return { success: true }
}
