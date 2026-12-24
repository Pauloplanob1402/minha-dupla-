'use client'

import { useRef, useState, type FormEvent } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAnonAuth } from '@/lib/supabase/useAnonAuth'

// Nudge, sem rótulo: o padrão protege (sem nome, conversa só com aceite
// dos dois) e o caminho mais fácil é tocar numa frase pronta e ajustar.
// Nada aqui obriga ninguém a se declarar — a situação fica implícita.
const STARTERS = [
  'Mudei de cidade e ainda estou conhecendo o lugar.',
  'Estou recomeçando e queria trocar ideia com quem também está.',
  'Nova fase por aqui. Alguém mais?',
]

export default function Hero() {
  const { userId } = useAnonAuth()
  const [message, setMessage] = useState('')
  const [posting, setPosting] = useState(false)
  const [done, setDone] = useState(false)
  const [failed, setFailed] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!userId || !message.trim() || posting) return
    setPosting(true)
    setFailed(false)
    const supabase = createClient()
    const { error } = await supabase.from('intentions').insert({
      user_id: userId,
      choice: 'jogar',
      message: message.trim(),
      display_name: 'Visitante',
      city: null,
    })
    setPosting(false)
    if (error) {
      // Retorno na hora: a frase continua no campo, nada se perde.
      setFailed(true)
      return
    }
    setMessage('')
    setDone(true)
    document.getElementById('mural')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="relative z-10 mx-auto max-w-[780px] px-5 pb-8 pt-10">
      <h1 className="text-[clamp(40px,8vw,72px)] font-extrabold leading-[1.02] tracking-tight text-[#f5f7fa]">
        O que você está vivendo?
      </h1>
      <form onSubmit={submit} className="mt-8">
        <input
          ref={inputRef}
          value={message}
          onChange={(e) => { setMessage(e.target.value); setDone(false); setFailed(false) }}
          placeholder="Uma frase basta..."
          maxLength={160}
          className="w-full rounded-2xl border border-[#394150] bg-[#171b22] px-5 py-5 text-xl text-white placeholder:text-zinc-500 outline-none focus:border-[#ffb020]"
          autoFocus
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {STARTERS.map((starter) => (
            <button
              key={starter}
              type="button"
              onClick={() => {
                setMessage(starter)
                setDone(false)
                setFailed(false)
                inputRef.current?.focus()
              }}
              className="rounded-full border border-[#394150] bg-[#0f1115] px-4 py-2 text-[15px] font-semibold text-zinc-300"
            >
              {starter.split(' e ')[0].replace(/\.$/, '')}
            </button>
          ))}
        </div>
        <button
          type="submit"
          disabled={!userId || posting || !message.trim()}
          className="mt-4 w-full rounded-2xl bg-[#ffb020] p-5 text-[20px] font-black text-[#111111] disabled:opacity-50"
        >
          {posting ? 'Deixando...' : done ? 'Frase deixada ✓' : 'Deixar minha frase'}
        </button>
      </form>
      <p aria-live="polite" className="mt-3 min-h-5 text-sm text-zinc-500">
        {failed
          ? 'Não foi agora. Sua frase ficou aqui — tente de novo.'
          : done
            ? 'Pronto, sem nome. Se alguém se reconhecer, a conversa abre.'
            : '18+ · sem nome · só conversa se os dois aceitarem'}
      </p>
    </section>
  )
}
