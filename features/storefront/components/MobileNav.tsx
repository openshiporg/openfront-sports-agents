'use client'

import { useState } from 'react'
import Link from 'next/link'
import * as Dialog from '@radix-ui/react-dialog'
import { Menu, X } from 'lucide-react'

const iconButton = 'inline-flex size-11 items-center justify-center rounded-lg text-white outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#c9a45c]'

// Phone menu: a full-height drawer with the same links as the desktop header.
export function MobileNav({ name, links, fontClass = '' }: { name: string; links: { href: string; label: string }[]; fontClass?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className={`${iconButton} -mr-2.5 md:hidden`} aria-label="Open menu"><Menu className="size-5" aria-hidden /></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="shop-fade fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content aria-describedby={undefined} className={`shop ${fontClass} shop-drawer fixed inset-y-0 right-0 z-50 flex h-dvh w-[min(20rem,85vw)] flex-col border-l border-white/10 bg-[#0b0c0f] text-zinc-100 shadow-xl outline-none`}>
          <div className="flex items-center justify-between gap-3 py-4 pl-5 pr-2.5">
            <Dialog.Title className="display truncate text-sm font-bold uppercase tracking-[0.2em] text-white">{name}</Dialog.Title>
            <Dialog.Close className={iconButton} aria-label="Close menu"><X className="size-5" aria-hidden /></Dialog.Close>
          </div>
          <nav aria-label="Main" className="flex flex-col border-t border-white/10 px-5 pb-[env(safe-area-inset-bottom)]">
            {links.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="flex min-h-12 items-center border-b border-white/10 font-medium transition-colors hover:text-[#e2c27f]">{l.label}</Link>
            ))}
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
