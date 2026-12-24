'use client'

import { useState, type FormEvent } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAnonAuth } from '@/lib/supabase/useAnonAuth'

export default function Hero() {
  const { userId } = useAnonAuth()
  const [message, setMessage] = useState('')
  const [posting, setPosting] = useState(false)
  const [done, setDone] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!userId || !message.trim() || posting) return
    setPosting(true)
    const supabase = createClient()
    const { error } = await supabase.from('intentions').insert({
      user_id: userId,
      choice: 'jogar',
      message: message.trim(),
      display_name: 'Visitante',
      city: null,
    })
    setPosting(false)
    if (!error) {
      setMessage('')
      setDone(true)
      document.getElementById('mural')?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <section className="relative z-10 mx-auto max-w-[780px] px-5 pb-8 pt-10">
      <h1 className="text-[clamp(40px,8vw,72px)] font-extrabold leading-[1.02] tracking-tight text-[#f5f7fa]">
        O que você está vivendo?
      </h1>
      <form onSubmit={submit} className="mt-8">
        <input
          value={message}
          onChange={(e) => { setMessage(e.target.value); setDone(false) }}
          placeholder="Mudei de cidade e ainda não tenho com quem sair..."
          className="w-full rounded-2xl border border-[#394150] bg-[#171b22] px-5 py-5 text-xl text-white placeholder:text-zinc-500 outline-none focus:border-[#ffb020]"
          autoFocus
        />
        <button
          type="submit"
          disabled={!userId || posting || !message.trim()}
          className="mt-4 w-full rounded-2xl bg-[#ffb020] p-5 text-[20px] font-black text-[#111111] disabled:opacity-50"
        >
          {posting ? 'Deixando...' : done ? 'Frase deixada ✓' : 'Deixar minha frase'}
        </button>
      </form>
      <p className="mt-3 text-sm text-zinc-500">18+ · sem nome</p>
    </section>
  )
}
