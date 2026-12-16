"use client"

import type { ReactNode } from "react"

import { SiteDialog } from "@/components/site-dialog"

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <SiteDialog title={title} onClose={onClose}>
      {children}
    </SiteDialog>
  )
}
