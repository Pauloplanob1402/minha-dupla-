'use client'

import { useState } from 'react'

// Convite para UMA pessoa certa, não divulgação.
// Frase simples e concreta, chegada suave, um toque só:
// quem manda não divulga um site — cuida de alguém.
const FALLBACK_URL = 'https://minha-dupla-two.vercel.app'

function siteUrl() {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin
  }
  return FALLBACK_URL
}

function inviteText() {
  return (
    'Lembrei de você. Vi um lugar onde pessoas contam, numa frase e sem nome, ' +
    'o que estão vivendo — e quem se reconhece pode conversar, só se os dois aceitarem. ' +
    'Não precisa responder nada. Só olhar já basta: ' +
    siteUrl()
  )
}

export default function ShareInvite() {
  const [copied, setCopied] = useState(false)

  const whatsappHref = () =>
    `https://wa.me/?text=${encodeURIComponent(inviteText())}`

  const emailHref = () =>
    `mailto:?subject=${encodeURIComponent('Lembrei de você')}` +
    `&body=${encodeURIComponent(inviteText())}`

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteText())
      setCopied(true)
      window.setTimeout(() => setCopied(false), 4000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section id="lembrou" className="px-6 pb-14">
      <div className="mx-auto max-w-3xl rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-center sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-white/50">
          Uma pessoa certa vale mais que mil cliques
        </p>
        <h2 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
          Lembrou de alguém?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-white/70">
          Manda só para essa pessoa, com a frase pronta. Sem nome, sem
          exposição e sem obrigação de responder. Só olhar já basta.
        </p>

        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a
            href={whatsappHref()}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full rounded-full bg-emerald-500 px-6 py-3 text-base font-bold text-white transition hover:bg-emerald-400 sm:w-auto"
          >
            Mandar no WhatsApp
          </a>
          <a
            href={emailHref()}
            className="w-full rounded-full border border-white/20 px-6 py-3 text-base font-bold text-white transition hover:bg-white/10 sm:w-auto"
          >
            Mandar por e-mail
          </a>
          <button
            type="button"
            onClick={copyInvite}
            className="w-full rounded-full border border-white/20 px-6 py-3 text-base font-bold text-white transition hover:bg-white/10 sm:w-auto"
          >
            {copied ? 'Frase copiada' : 'Copiar a frase'}
          </button>
        </div>

        <p aria-live="polite" className="mt-4 min-h-6 text-sm text-white/60">
          {copied
            ? 'Pronto. Você cuidou de alguém.'
            : '“Lembrei de você. Só olhar já basta.”'}
        </p>
      </div>
    </section>
  )
}
