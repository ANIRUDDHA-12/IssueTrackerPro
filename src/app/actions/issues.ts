"use server"
import { createClient } from "@/utils/supabase/server"
import { revalidatePath } from "next/cache"
import { after } from "next/server"
import { resend } from "@/utils/resend"
import { autoTagIssue, generateCordinates } from "@/lib/ai"
import { LABEL_COLORS, isDueDate } from "@/lib/board"

const LIST_GONE = {success:false,error:"That list doesn't exist any more. Reload the page."}

export type CreateIssueResult = {success:boolean,error?:string}

export async function createIssue(formData:FormData):Promise<CreateIssueResult>{
    const supabase = await createClient()
    const {data,error:authError} = await supabase.auth.getUser()

    if(authError || !data.user){
        return({success:false,error:"Please log in again."})
    }

    const title = String(formData.get('title') ?? "").trim()
    const description = String(formData.get('description') ?? "").trim()
    const listId = String(formData.get('list_id') ?? "")

    if(!title){
        return({success:false,error:"Give the card a title."})
    }
    if(!listId){
        return({success:false,error:"Choose a list for the card."})
    }

    const [aiResponse,embeddingCoordinates] = await Promise.all([
        autoTagIssue(title,description),
        generateCordinates(title + ":" + description)
    ])

    const { error}= await supabase.from('issues').insert({
        title,
        description,
        // The database fills in the status that belongs to the list.
        list_id: listId,
        priority: aiResponse?.priority || "LOW",
        type: aiResponse?.type || "TASK",
        created_by: data.user.id,
        embedding:embeddingCoordinates
    })
    if(error?.code === "23503") return LIST_GONE
    if(error){
    return({success:false,error:error.message})

    }
    revalidatePath("/dashboard","layout")

    return{success:true}
}

type IssueChange = {list_id?:string,position?:number,due_date?:string|null,label_colors?:string[]}

export async function updateIssue(issueId:string,change:IssueChange){
    const supabase = await createClient()

    const{data,error:authError} = await supabase.auth.getUser()
    if(authError || !data.user){
        return ({success:false,error:"Please log in again."})
    }

    const fields:IssueChange = {}
    if(change.list_id !== undefined){
        fields.list_id = String(change.list_id)
    }
    if(change.position !== undefined){
        if(!Number.isFinite(change.position)) return({success:false,error:"That position isn't valid."})
        fields.position = change.position
    }
    if(change.due_date !== undefined){
        if(change.due_date !== null && !isDueDate(change.due_date)) return({success:false,error:"That date isn't valid."})
        fields.due_date = change.due_date
    }
    if(change.label_colors !== undefined){
        const wanted = change.label_colors
        if(!Array.isArray(wanted)) return({success:false,error:"Those labels aren't valid."})
        fields.label_colors = LABEL_COLORS.map((label)=>label.id).filter((id)=>wanted.includes(id))
    }

    const {data:updated,error}= await supabase
    .from("issues")
    .update(fields)
    .eq("id",issueId)
    .select("status")

    if(error?.code === "23503") return LIST_GONE
    if(error){
        return({success:false,error:error.message})
    }
    // Access rules block a change silently: no error, but no row comes back.
    if(updated.length === 0){
        return({success:false,error:"You don't have permission to change this card."})
    }

    if(fields.list_id && updated[0].status === "DONE"){
        const message = {
            content: `TASK COMPLETED TICKET ${issueId} WAS JUST MOVED TO DONE`
        }
        try{
            await fetch(process.env.DISCORD_WEBHOOK_URL!,{
                method:"POST",
                headers:{"Content-Type":"application/json"},
                body:JSON.stringify(message),
            })
        }catch(error){
            console.log("Failed to ping discord",error)
        }
    }
        revalidatePath("/dashboard","layout")
    return {success:true}
}

export async function updateIssueText(issueId:string,change:{title?:string,description?:string}){
    const supabase = await createClient()

    const {data,error:authError} = await supabase.auth.getUser()
    if(authError || !data.user){
        return({success:false,error:"Please log in again."})
    }

    const fields:{title?:string,description?:string} = {}
    if(change.title !== undefined){
        fields.title = String(change.title).trim()
        if(!fields.title) return({success:false,error:"Give the card a title."})
    }
    if(change.description !== undefined){
        fields.description = String(change.description).trim()
    }

    const {data:updated,error} = await supabase
    .from("issues")
    .update(fields)
    .eq("id",issueId)
    .select("title, description")

    if(error){
        return({success:false,error:error.message})
    }
    if(updated.length === 0){
        return({success:false,error:"You don't have permission to edit this card."})
    }

    // AI search matches on the text, so refresh its data without making the user wait.
    const {title,description} = updated[0]
    after(async ()=>{
        const embedding = await generateCordinates(title + ":" + (description ?? ""))
        if(!embedding) return
        const {error:embeddingError} = await supabase.from("issues").update({embedding}).eq("id",issueId)
        if(embeddingError) console.error("Could not refresh AI search data:",embeddingError.message)
    })

    revalidatePath("/dashboard","layout")
    return({success:true})
}

export async function deleteIssue(issueId:string){
    const supabase = await createClient()

    const {data,error:authError}  = await supabase.auth.getUser()

    if(authError || !data.user){
        return({success:false,error:"Please log in again."})
    }

    const {data:adminData,error:adminError} = await supabase
    .from("admins")
    .select("user_id")
    .eq("user_id",data.user.id)
    .single()

    if (adminError || !adminData) {
        return { success: false, error: "Access Denied: Admins Only" };
    }

    const {data:deleted,error} = await supabase
    .from("issues")
    .delete()
    .eq("id",issueId)
    .select("id")

    if(error){
        return({success:false,error:error.message})
    }
    if(deleted.length === 0){
        return({success:false,error:"You don't have permission to delete this card."})
    }
    
    revalidatePath("/dashboard","layout")
    return{success:true}
}

export async function updateIssueAssignee(issueId: string, assigneeId: string | null) {
    const supabase = await createClient();


    const { data, error: authError } = await supabase.auth.getUser();
    if (authError || !data.user) {
        return { success: false, error:"Please log in again." };
    }

    const { data: updated, error } = await supabase
        .from("issues")
        .update({ assigned_to: assigneeId })
        .eq("id", issueId)
        .select("id");

    if (error) {
        return { success: false, error: error.message };
    }
    if (updated.length === 0) {
        return { success: false, error: "You don't have permission to change this card." };
    }



    const {data:profile,error:profileError} = await supabase
        .from("profiles")
        .select("email")
        .eq("id",assigneeId)
        .single()
    
        if (profileError) {
    console.error("Could not fetch profile for email notification.")
  }

    // try{
    //     await resend.emails.send({
    //         from:"Issues Tracker <onboarding@resend.dev>",
    //         to:"",
    //         subject:"New Assignment",
    //         html:"<p>Hello you've been assigned a new issue likewise.</p>"
    //     })
    // }catch(emailError){
    //     console.error("Resend error:", emailError)
    // }
    // 3. The Refresh
    revalidatePath("/dashboard","layout");
    return { success: true };
}

export interface SearchResult{
    id:string,
    title:string,
    description:string,
    priority:string,
    status:string,
    similarity:number
}

export async function searchIssues(seearchQuery:string):Promise<SearchResult [] | null>{
    const supabase = await createClient()
    const {data:auth,error:authError} = await supabase.auth.getUser()
    if(authError || !auth.user){
        return null
    }

    try{
        const queryCoordinates = await generateCordinates(seearchQuery)
        if(!queryCoordinates) return null

        const {data,error} = await supabase.rpc('match_issues',{
            query_embedding:queryCoordinates,
            match_threshold: 0.5,
            match_count: 5
        })
        if(error){
            console.error("semantic search failed",error)
            return null
        }
        return data as SearchResult[]
    }catch(error){
        console.error("Semantic Search Crashed:", error);
        return null
    }
}   

export async function getNearIssues(id:string,title:string,description:string):Promise<SearchResult [] | null>{
    const supabase  = await createClient()
    const {data:auth,error:authError} = await supabase.auth.getUser()
    if(authError || !auth.user){
        return null
    }

    const queryEmbedding = await generateCordinates(title + " : "+ description)
     
    const{data,error} = await supabase.rpc('match_issues',{
        query_embedding:queryEmbedding,
        match_threshold:0.6,
        match_count:5,
        current_issue_id:id,
    })
    if(error){
        console.error("failed to find similar items",error)
        return null
    }
    return data as SearchResult[]
}



export async function backfillOldTickets() {
    const supabase = await createClient();
    const {data:auth,error:authError} = await supabase.auth.getUser()
    if(authError || !auth.user){
        return { success: false, error:"Please log in again." }
    }

    // STEP 1: Fetch the Ghosts
    // Write a Supabase query to SELECT all columns FROM "issues" 
    // WHERE the "embedding" column IS null.
    const { data: oldTickets, error: fetchError } = await supabase
    .from("issues")
    .select("*")
    .is("embedding",null)

    if (fetchError || !oldTickets) return { success: false, error: "Failed to fetch" };
    if (oldTickets.length === 0) return { success: true, message: "No old tickets found!" };

    // STEP 2: The Loop
    for (const ticket of oldTickets) {
        
        // STEP 3: The Translation
        const textToEmbed = ticket.title + " : " + ticket.description;
        const coordinates = await generateCordinates(textToEmbed); // Wait for the AI!

        // STEP 4: The Precision Update
        // Write a Supabase query to UPDATE the "issues" table.
        // Set the { embedding: coordinates }.
        // Make sure you use .eq("id", ticket.id) so you don't overwrite everything!
        const { error: updateError } = await supabase
        .from("issues")
        .update({embedding:coordinates})
        .eq("id",ticket.id)

        if (updateError) {
            console.error(`Failed to update ticket ${ticket.id}`);
        } else {
            console.log(`Successfully embedded ticket: ${ticket.title}`);
        }
    }

    return { success: true, message: "Backfill Complete!" };
}