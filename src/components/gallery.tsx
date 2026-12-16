'use client'

import { useEffect, useState } from 'react'
import { useChosenImage } from './chosen-image.tsx'

/** The product's pictures: a large one and a row of thumbnails to switch between them. */
export function Gallery({ images }: { images: ReadonlyArray<{ url: string; alt?: string }> }) {
  const [current, setCurrent] = useState(0)
  const chosen = useChosenImage().url
  // Choosing an option shows its picture.
  useEffect(() => {
    const index = images.findIndex((image) => image.url === chosen)
    if (index >= 0) setCurrent(index)
  }, [chosen, images])
  const shown = images[current] ?? images[0]
  if (!shown) return null
  return (
    <div className="gallery">
      <div className="gallery-main">
        <img src={shown.url} alt={shown.alt ?? ''} />
      </div>
      {images.length > 1 ? (
        <div className="thumbs">
          {images.map((image, i) => (
            <button
              type="button"
              key={image.url}
              className={i === current ? 'thumb current' : 'thumb'}
              aria-label={`Picture ${i + 1} of ${images.length}`}
              aria-current={i === current}
              onClick={() => setCurrent(i)}
            >
              <img src={image.url} alt="" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
