import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { RichText } from '../../components/rich-text.tsx'
import { getPage, getPageSlugs } from '../../lib/vandra.ts'

type Params = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return (await getPageSlugs()).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const page = await getPage((await params).slug)
  return page ? { title: page.title, description: page.description } : {}
}

export default async function Page({ params }: Params) {
  const page = await getPage((await params).slug)
  if (!page) notFound()
  return (
    <article className="wrap narrow section prose">
      <h1>{page.title}</h1>
      {page.description ? <p className="lead">{page.description}</p> : null}
      <RichText value={page.body} />
    </article>
  )
}
