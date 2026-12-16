'use client'

import { createContext, type ReactNode, useContext, useState } from 'react'

/**
 * The picture of the option chosen on a product page, shared between the
 * option picker (which sets it) and the gallery (which shows it).
 */
const Chosen = createContext<{ url?: string; choose(url?: string): void }>({ choose() {} })

export function ChosenImage({ initial, children }: { initial?: string; children: ReactNode }) {
  const [url, choose] = useState(initial)
  return <Chosen.Provider value={{ url, choose }}>{children}</Chosen.Provider>
}

export const useChosenImage = () => useContext(Chosen)
