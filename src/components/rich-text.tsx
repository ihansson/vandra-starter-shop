import { PortableText, type PortableTextComponents } from '@portabletext/react'

/** How the body's custom blocks are shown. Text, lists and links need nothing here. */
const components: PortableTextComponents = {
  types: {
    code: ({ value }) => (
      <pre>
        <code>{value.code}</code>
      </pre>
    ),
    image: ({ value }) => <img src={value.src} alt={value.alt ?? ''} title={value.title} />,
    table: ({ value }) => {
      const [head, ...rows] = (value.rows ?? []) as Array<{ _key: string; cells?: string[] }>
      const cells = (row: { cells?: string[] } | undefined, Cell: 'th' | 'td') =>
        // biome-ignore lint/suspicious/noArrayIndexKey: a cell's place is its identity
        row?.cells?.map((cell, i) => <Cell key={i}>{cell}</Cell>)
      return (
        <table>
          <thead>
            <tr>{cells(head, 'th')}</tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row._key}>{cells(row, 'td')}</tr>
            ))}
          </tbody>
        </table>
      )
    },
    horizontalRule: () => <hr />,
  },
}

export function RichText({ value }: { value: unknown }) {
  return value ? <PortableText value={value as never} components={components} /> : null
}
