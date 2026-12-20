import { del, put } from '@vercel/blob'

export async function storeImportFile(filename: string, buffer: Buffer, contentType: string) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return null
  }

  const blob = await put(`imports/${Date.now()}-${filename}`, buffer, {
    access: 'public',
    contentType,
    token: process.env.BLOB_READ_WRITE_TOKEN,
  })

  return blob.url
}

export async function deleteImportFile(url: string | null | undefined) {
  if (!url || !process.env.BLOB_READ_WRITE_TOKEN) return
  try {
    await del(url, { token: process.env.BLOB_READ_WRITE_TOKEN })
  } catch (error) {
    console.error('[import] failed to delete blob:', error instanceof Error ? error.message : 'unknown')
  }
}
