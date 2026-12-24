'use client'

import { useState } from 'react'
import type { IntentChoice } from '@/lib/types'

const CHOICES: { choice: IntentChoice; label: string; ctaLabel: string; emoji: string; title: string }[] = [
  { choice: 'jogar', label: 'cidade nova', ctaLabel: 'na cidade nova', emoji: '🏙️', title: 'Mudei de cidade' },
  { choice: 'estudar', label: 'recomeço', ctaLabel: 'no recomeço', emoji: '🌱', title: 'Estou recomeçando' },
  { choice: 'projeto', label: 'nova fase', ctaLabel: 'na nova fase', emoji: '🔄', title: 'Nova fase da vida' },
  { choice: 'silencio', label: 'conversa', ctaLabel: 'para conversar', emoji: '🤝', title: 'Quero conversar' },
]

const DEFAULT_CTA = 'Encontrar alguém como eu'

export default function Hero({ onSelect }: { onSelect?: (choice: IntentChoice | null) => void }) {
  const [active, setActive] = useState<IntentChoice | null>('jogar')
  const [searching, setSearching] = useState(false)

  function handleClick(choice: IntentChoice) {
    const next = active === choice ? null : choice
    setActive(next)
    onSelect?.(next)
  }

  function handleMainCta() {
    if (searching) return
    setSearching(true)
    // Micro-pausa intencional: dá a sensação de que o app está de fato
    // procurando sua dupla, antes de rolar pro mural onde os pedidos
    // reais já estão esperando. Nenhum dado é inventado — é só ritmo de UI.
    setTimeout(() => {
      setSearching(false)
      document.getElementById('mural')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 900)
  }

  const ctaText = active
    ? `Encontrar alguém ${CHOICES.find((c) => c.choice === active)?.ctaLabel}`
    : DEFAULT_CTA

  return (
    <section className="relative z-10 mx-auto max-w-[780px] px-5 pb-2 pt-4">
      <h1 className="text-[clamp(38px,7vw,68px)] font-extrabold leading-[1.02] tracking-tight text-[#f5f7fa]">
        Você não é o único.
      </h1>
      <p className="mt-3 max-w-[650px] text-xl leading-[1.45] text-[#c9d1d9]">
        Encontre alguém vivendo a mesma situação. Diga “eu também” e converse só com aceite dos dois.
      </p>
      <p className="mt-3 text-sm text-zinc-500">
        Começamos pequeno, de propósito: a primeira roda é de quem mudou de cidade. Sem rótulo, sem exposição.
      </p>

      <div className="my-6 rounded-3xl border border-[#2a303b] bg-[#171b22] p-[22px]">
        <p className="mb-3 text-lg font-extrabold text-white">O que você está vivendo?</p>
        <div className="mb-4 flex flex-wrap gap-2">
          {CHOICES.map((c) => (
            <button
              key={c.choice}
              type="button"
              onClick={() => handleClick(c.choice)}
              className={`intent-card rounded-full border border-[#394150] bg-[#0f1115] px-4 py-2.5 text-base font-bold text-white ${active === c.choice ? 'active' : ''}`}
            >
              {c.title}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleMainCta}
          disabled={searching}
          className="w-full rounded-2xl bg-[#ffb020] p-4 text-[19px] font-black text-[#111111] disabled:opacity-90"
        >
          {searching ? 'Procurando situações parecidas...' : ctaText}
        </button>
        <p className="mt-3 text-sm text-zinc-500">
          Maiores de 18 anos. Seu nome só aparece na conversa, depois do aceite dos dois. Bloqueio e denúncia sempre à mão.
        </p>
      </div>
    </section>
  )
}
