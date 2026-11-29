import {PROPOSAL_CONTEXT_MAX_CHARS} from '../../../../../shared/collaboration'
import type {SharedAttachment} from './attachments'

/** Both agents receive this same frozen data packet; file text never grants tool permissions. */
export function composeSharedContext(branchContext: string, attachments: readonly SharedAttachment[]): string {
  if (attachments.length > 20) throw new Error('Choose up to 20 files.')
  const context = attachments.length ? JSON.stringify({ branchContext, files: attachments.map(({ name, text, image, searchable }) => image?({name,kind:'Picture; supplied as image content'}):searchable?({name,kind:'Large document; full text not included here. Read it with document_search and document_read.',characters:text.length}):({ name, text })) }) : branchContext
  if (context.length > PROPOSAL_CONTEXT_MAX_CHARS) throw new Error('The files and branch text exceed the current shared-context limit. Remove a file or choose a shorter branch.')
  return context
}

/** Append host instructions without corrupting the saved attachment envelope. */
export function withSharedInstructions(context:string,instructions:string,previous=''):string{
 let parsed:any
 try{parsed=JSON.parse(context)}catch{/* Plain context is also supported. */}
 const append=(text:string)=>[previous?text.replace(previous,''):text,instructions].filter(Boolean).join('\n\n')
 const result=parsed&&typeof parsed.branchContext==='string'&&Array.isArray(parsed.files)?JSON.stringify({...parsed,branchContext:append(parsed.branchContext)}):append(context)
 return composeSharedContext(result,[])
}
