import type { ActionResult } from '@/lib/actions/admin/shared'
import { uploadMediaAction } from '@/lib/actions/admin/media'
import { formatLimit, type UploadLimits } from '@/lib/runtime-env'
import type { MediaInfo } from './editor-kit'

export type UploadKind = 'image' | 'document' | 'auto'
export type UploadFailure = { name: string; message: string }
export type UploadResult = ActionResult<{ items: MediaInfo[]; failed: UploadFailure[] }>

export const MAX_FILES_PER_UPLOAD = 10
const DOCUMENT_NAME = /\.(pdf|docx|xlsx)$/i
const DOCUMENT_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
])

function displayName(file: File) {
  return (file.name || 'file').slice(0, 200)
}

/**
 * The size limit that applies to a file. With "auto" the server decides by content; here the name and type
 * are good enough to pick the right limit before anything is sent.
 */
export function uploadLimitFor(file: File, kind: UploadKind, limits: UploadLimits) {
  const isDocument = kind === 'document' || (kind === 'auto' && (DOCUMENT_TYPES.has(file.type) || DOCUMENT_NAME.test(file.name)))
  return isDocument
    ? { bytes: limits.documentBytes, message: `Documents must be ${formatLimit(limits.documentBytes)} or smaller.` }
    : { bytes: limits.imageBytes, message: `Images must be ${formatLimit(limits.imageBytes)} or smaller.` }
}

/** The file that is too large for its limit, as a ready-made message – or null when the file may be sent. */
export function tooLargeMessage(file: File, kind: UploadKind, limits: UploadLimits) {
  const limit = uploadLimitFor(file, kind, limits)
  return file.size > limit.bytes ? limit.message : null
}

/** Removes the "name: " prefix the server puts in front of a refusal for a single file. */
function reason(message: string, name: string) {
  return message.startsWith(`${name}: `) ? message.slice(name.length + 2) : message
}

/** Same wording as the server uses for a batch (see uploadMediaAction). */
export function summarizeUploads(items: MediaInfo[], failed: UploadFailure[]): UploadResult {
  if (items.length === 0) {
    const message =
      failed.length === 1
        ? `${failed[0]!.name}: ${failed[0]!.message}`
        : `None of the files could be uploaded. ${failed.map((f) => `${f.name}: ${f.message}`).join(' ')}`
    return { ok: false, code: 'INVALID', message }
  }
  const message =
    failed.length === 0
      ? `${items.length} file${items.length === 1 ? '' : 's'} uploaded.`
      : `${items.length} uploaded, ${failed.length} refused: ${failed.map((f) => `${f.name} (${f.message})`).join('; ')}`
  return { ok: true, message, data: { items, failed } }
}

/**
 * Uploads the files one request at a time. Hosting platforms limit the size of a single request (4.5 MB on
 * Vercel), and one file per request lets the others succeed when one is refused. Files over the size limit are
 * refused here without being sent. The combined result reads exactly like the result of one request.
 */
export async function uploadFiles(files: File[], kind: UploadKind, limits: UploadLimits): Promise<UploadResult> {
  if (files.length === 0) return { ok: false, code: 'INVALID', message: 'Choose at least one file to upload.' }
  if (files.length > MAX_FILES_PER_UPLOAD) return { ok: false, code: 'INVALID', message: `Upload at most ${MAX_FILES_PER_UPLOAD} files at a time.` }
  const items: MediaInfo[] = []
  const failed: UploadFailure[] = []
  for (const file of files) {
    const name = displayName(file)
    const tooLarge = tooLargeMessage(file, kind, limits)
    if (tooLarge) {
      failed.push({ name, message: tooLarge })
      continue
    }
    const fd = new FormData()
    fd.set('kind', kind)
    fd.append('files', file)
    let r: UploadResult
    try {
      r = await uploadMediaAction(fd)
    } catch {
      failed.push({ name, message: 'The server could not be reached. Check your connection and try again.' })
      continue
    }
    if (r.ok) {
      items.push(...(r.data?.items ?? []))
      failed.push(...(r.data?.failed ?? []))
    } else if (r.code === 'UNAUTHENTICATED' || r.code === 'FORBIDDEN') {
      // Every further file would be refused the same way. Files already uploaded stay in the library.
      return r
    } else {
      failed.push({ name, message: reason(r.message, name) })
    }
  }
  return summarizeUploads(items, failed)
}
