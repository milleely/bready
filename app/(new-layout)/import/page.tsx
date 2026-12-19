import { ImportPageContent } from "@/components/import-page-content"

export default async function ImportPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { id } = await searchParams
  return <ImportPageContent importId={typeof id === 'string' ? id : undefined} />
}
