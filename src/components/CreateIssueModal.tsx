"use client"

import { useState, useEffect } from "react";
import { createIssue, searchIssues, SearchResult } from "@/app/actions/issues"; 
import toast from "react-hot-toast";


export default function CreateIssueModal({listId,buttonText,className=""}:{listId:string,buttonText:string,className?:string}){
    // State to control if modal is visible
    const [ isOpen,setIsOpen]= useState(false)
    const [isLoading,setIsLoading]=useState(false)
    const[error,setError]=useState<string | null>(null)

    // for duplicate detection state
    const[title,setTitle]= useState("")
    const [duplicates, setDuplicates] = useState<SearchResult[]>([]);
    const [isChecking, setIsChecking] = useState(false);

    useEffect(()=>{
      if(title.trim().length<5) return

      let cancelled = false
      const delayTimer = setTimeout(async ()=>{
        setIsChecking(true)
        const results = await searchIssues(title).catch(()=>null)
        if(cancelled) return
        // only warn about cards that are at least a 60% match
        setDuplicates(results?.filter(ticket=>ticket.similarity>=0.60) ?? [])
        setIsChecking(false)
      },800)

      return ()=>{
        cancelled = true
        clearTimeout(delayTimer)
      }
    },[title])

    function handleTitleChange(value:string){
      setTitle(value)
      setDuplicates([])
      setIsChecking(false)
    }

    function closeModal(){
      setIsOpen(false)
      setError(null)
      handleTitleChange("")
    }

    async function handleSubmit(e:React.SubmitEvent<HTMLFormElement>){
        e.preventDefault()
        setIsLoading(true)
        setError(null)

        // grab the data from the form
    const formData = new FormData(e.currentTarget)

    // calling the server action
    const result = await createIssue(formData).catch(()=>({success:false,error:"Couldn't reach the server. Try again."}))

    setIsLoading(false)
    if(!result.success){
        setError(result.error ?? "The card couldn't be added. Try again.")
        return
    }
    toast.success("Card added")
    closeModal()
    }

    return (
    <>
      {/* 1. The Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`h-11 cursor-pointer rounded-lg bg-[#F2B134] px-4 font-semibold text-[#12262B] hover:bg-[#FFC44D] ${className}`}
      >
        {buttonText}
      </button>

      {/* 2. The Modal Overlay (Only renders if isOpen is true) */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          
          {/* 3. The Modal Container */}
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl border border-gray-200">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">New card</h2>
              <button 
                type="button"
                aria-label="Close"
                onClick={closeModal}
                className="text-slate-500 hover:text-slate-700 transition-colors"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </div>
            )}

            {/* 4. The Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <input type="hidden" name="list_id" value={listId} />

              <div>
                <label className="block text-sm font-medium text-slate-900">
                    Title {isChecking && <span className="text-xs text-[#17505C] font-normal ml-2">AI is analyzing...</span>}
                </label>
                <input
                  type="text"
                  name="title"
                  required
                  value={title} 
                  onChange={(e) => handleTitleChange(e.target.value)} 
                  className="mt-1 block w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-[#17505C] focus:outline-none focus:ring-2 focus:ring-[#17505C] transition-all duration-200"
                  placeholder="e.g., Login button is broken"
                />
              </div>

              {/* --- AI DUPLICATE WARNING BANNER --- */}
              {duplicates.length > 0 && (
                <div className="rounded-lg bg-orange-50 p-4 border border-orange-200">
                  <h3 className="text-sm font-bold text-orange-800 flex items-center gap-2">
                    ⚠️ Possible Duplicate Detected
                  </h3>
                  <ul className="mt-2 flex flex-col gap-2">
                      {duplicates.map(ticket => (
                          <li key={ticket.id} className="text-xs bg-white p-2 rounded-lg border border-orange-100 flex justify-between items-center text-slate-800">
                              <span className="font-semibold truncate pr-2">{ticket.title}</span>
                              <span className="bg-orange-200 text-orange-800 px-2 py-1 rounded-full whitespace-nowrap">
                                  {Math.round(ticket.similarity * 100)}% Match
                              </span>
                          </li>
                      ))}
                  </ul>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-900">Description</label>
                <textarea
                  name="description"
                  required
                  rows={4}
                  className="mt-1 block w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-[#17505C] focus:outline-none focus:ring-2 focus:ring-[#17505C] transition-all duration-200"
                  placeholder="Describe the issue in detail..."
                />
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-lg px-4 py-2 text-sm font-medium text-slate-500 hover:bg-gray-100 transition-all duration-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="rounded-lg bg-[#17505C] px-4 py-2 text-sm font-medium text-white hover:bg-[#0D3A44] disabled:opacity-60 transition-all duration-200"
                >
                  {isLoading ? "Adding…" : "Add card"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
    
}