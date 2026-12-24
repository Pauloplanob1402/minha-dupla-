'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useAnonAuth } from '@/lib/supabase/useAnonAuth'
import type { Intention } from '@/lib/types'

const CHOICE_EMOJI: Record<string, string> = {
  jogar: '🏙️',
  estudar: '🌱',
  projeto: '🔄',
  silencio: '🤝',
}

function timeAgo(iso: string) {
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000))
  if (diffMin < 1) return 'agora mesmo'
  if (diffMin < 60) return `há ${diffMin} min`
  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return `há ${diffHours}h`
  const diffDays = Math.floor(diffHours / 24)
  return `há ${diffDays}d`
}

// Só considera "ao vivo" pedidos postados nas últimas 2 horas — sem isso,
// um post de teste feito ontem continuaria aparecendo pra sempre no mural.
const MURAL_FRESHNESS_HOURS = 24 * 7
const PAGE_SIZE = 10

export default function Mural() {
  const { userId } = useAnonAuth()
  const router = useRouter()
  const [items, setItems] = useState<Intention[]>([])
  const [connectingId, setConnectingId] = useState<string | null>(null)
  const [connectedId, setConnectedId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const [formChoice, setFormChoice] = useState<'jogar' | 'estudar' | 'projeto' | 'silencio'>('jogar')
  const [formMessage, setFormMessage] = useState('')
  const [posting, setPosting] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const blockedIdsRef = useRef<Set<string>>(new Set())
  const [hasMore, setHasMore] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const offsetRef = useRef(0)
  const loadingRef = useRef(false)
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!userId) return
    const supabase = createClient()

    async function load() {
      const freshSince = new Date(Date.now() - MURAL_FRESHNESS_HOURS * 60 * 60 * 1000).toISOString()

      // Busca quem esse usuário já bloqueou, pra nunca mostrar os pedidos
      // dessas pessoas no mural.
      const { data: blockData } = await supabase
        .from('blocks')
        .select('blocked_id')
        .eq('blocker_id', userId)
      const blockedSet = new Set((blockData ?? []).map((b) => b.blocked_id))
      blockedIdsRef.current = blockedSet

      const { data, error } = await supabase
        .from('intentions')
        .select('*')
        .eq('status', 'open')
        .gte('created_at', freshSince)
        .order('created_at', { ascending: false })
        .range(0, PAGE_SIZE - 1)

      if (error) {
        console.error('Erro ao carregar mural:', error.message)
        return
      }
      if (data) {
        offsetRef.current = data.length
        setHasMore(data.length === PAGE_SIZE)
        setItems((data as Intention[]).filter((i) => !blockedSet.has(i.user_id)))
      }
    }

    load()

    // Realtime: qualquer novo pedido criado por qualquer usuário aparece
    // na hora pra todo mundo que estiver com a página aberta.
    const channel = supabase
      .channel('mural-intentions')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'intentions' },
        (payload) => {
          const newItem = payload.new as Intention
          if (blockedIdsRef.current.has(newItem.user_id)) return
          setItems((prev) => (prev.some((i) => i.id === newItem.id) ? prev : [newItem, ...prev]))
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'intentions' },
        (payload) => {
          const updated = payload.new as Intention
          if (updated.status !== 'open') {
            setItems((prev) => prev.filter((i) => i.id !== updated.id))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId])

  async function loadMore() {
    if (!userId || loadingRef.current || !hasMore) return
    loadingRef.current = true
    setLoadingMore(true)
    const supabase = createClient()
    const freshSince = new Date(Date.now() - MURAL_FRESHNESS_HOURS * 60 * 60 * 1000).toISOString()
    const from = offsetRef.current
    const { data, error } = await supabase
      .from('intentions')
      .select('*')
      .eq('status', 'open')
      .gte('created_at', freshSince)
      .order('created_at', { ascending: false })
      .range(from, from + PAGE_SIZE - 1)
    if (!error && data) {
      offsetRef.current = from + data.length
      setHasMore(data.length === PAGE_SIZE)
      const fresh = (data as Intention[]).filter((i) => !blockedIdsRef.current.has(i.user_id))
      setItems((prev) => {
        const seen = new Set(prev.map((i) => i.id))
        return [...prev, ...fresh.filter((i) => !seen.has(i.id))]
      })
    }
    loadingRef.current = false
    setLoadingMore(false)
  }

  // Feed infinito: quando o fim da lista aparece na tela, busca a próxima página.
  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0]?.isIntersecting) loadMore() },
      { rootMargin: '400px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, hasMore, items.length])

  // Remove da tela pedidos que "envelheceram" além do limite de frescor,
  // caso a aba fique aberta por muito tempo sem refresh.
  useEffect(() => {
    const interval = setInterval(() => {
      const cutoff = Date.now() - MURAL_FRESHNESS_HOURS * 60 * 60 * 1000
      setItems((prev) => prev.filter((item) => new Date(item.created_at).getTime() >= cutoff))
    }, 60000)
    return () => clearInterval(interval)
  }, [])

  async function toparDupla(intention: Intention) {
    if (!userId || connectingId) return

    const supabase = createClient()

    // Se essa pessoa nunca postou nada e ainda está com o nome padrão,
    // pergunta o nome agora — senão ela aparece como "Visitante" pra
    // sempre na sala e no card de conquista.
    const { data: myProfile } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('id', userId)
      .single()

    if (!myProfile?.display_name || myProfile.display_name === 'Visitante') {
      const typedName = window.prompt('Vocês vão conversar. Como você quer ser chamado na sala?')
      if (typedName && typedName.trim()) {
        await supabase.from('profiles').update({ display_name: typedName.trim() }).eq('id', userId)
      }
    }

    setConnectingId(intention.id)

    // Aceite numa transação só no banco: fecha a situação, cria a sala
    // e credita os pontos. Impede duas pessoas aceitarem a mesma situação.
    const { data: roomId, error: acceptError } = await supabase.rpc('accept_intention', {
      p_intention_id: intention.id,
    })

    if (acceptError || !roomId) {
      console.error('Erro ao aceitar situação:', acceptError?.message)
      setToast('Essa situação já foi aceita por outra pessoa.')
      setConnectingId(null)
      return
    }

    setConnectedId(intention.id)
    setToast('Sala aberta! Te levando pra lá...')
    setTimeout(() => router.push(`/sala/${roomId}`), 900)
  }

  async function postIntention(e: FormEvent) {
    e.preventDefault()
    if (!userId || !formMessage.trim() || posting) return
    setPosting(true)

    const supabase = createClient()
    const trimmedName = 'Visitante'

    const { error } = await supabase.from('intentions').insert({
      user_id: userId,
      choice: formChoice,
      message: formMessage.trim(),
      display_name: trimmedName,
      city: null,
    })

    if (error) {
      console.error('Erro ao postar intenção:', error.message)
    } else {
      setFormMessage('')
      setShowForm(false)
      setToast('Frase deixada. Você não precisa esperar aqui — se alguém se reconhecer, a conversa abre.')
      window.setTimeout(() => setToast(null), 6000)
    }
    setPosting(false)
  }

  return (
    <section id="mural" className="relative z-10 max-w-5xl mx-auto px-6 pb-16">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald animate-pulse-ring" />
          Situações agora
        </h2>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="shrink-0 text-xs font-semibold text-white bg-violet/20 hover:bg-violet/30 border border-violet/50 rounded-full px-4 py-2 transition-colors"
        >
          {showForm ? '✕ Cancelar' : '+ Deixar uma frase'}
        </button>
      </div>

      <p className="text-sm text-zinc-500 mb-4">Primeira roda: quem mudou de cidade. Outras situações também podem deixar uma frase — começamos pequeno para ninguém entrar num lugar vazio.</p>

      {showForm && (
        <form
          onSubmit={postIntention}
          className="flex flex-col sm:flex-row gap-2 mb-4 bg-surface border border-white/10 rounded-xl p-3"
        >
          <select
            value={formChoice}
            onChange={(e) => setFormChoice(e.target.value as typeof formChoice)}
            className="bg-surface2 border border-white/10 rounded-lg px-3 py-2 text-sm text-white shrink-0"
          >
            <option value="jogar">🏙️ Mudei de cidade</option>
            <option value="estudar">🌱 Recomeçando</option>
            <option value="projeto">🔄 Nova fase</option>
            <option value="silencio">🤝 Quero conversar</option>
          </select>
          <input
            value={formMessage}
            onChange={(e) => setFormMessage(e.target.value)}
            placeholder="Uma frase sobre o que você está vivendo..."
            className="flex-1 bg-surface2 border border-white/10 rounded-lg px-3 py-2 text-sm text-white"
          />
          <button
            type="submit"
            disabled={!userId || posting || !formMessage.trim()}
            className="cta-gradient text-white text-sm font-semibold rounded-lg px-4 py-2 shrink-0 disabled:opacity-50"
          >
            {posting ? 'Deixando...' : 'Deixar minha frase'}
          </button>
        </form>
      )}
      {showForm && (
        <p className="text-xs text-zinc-500 mb-4">Sem nome aqui. O nome só aparece na conversa, se os dois aceitarem.</p>
      )}

      <div className="flex flex-col gap-3">
        {items.length === 0 && (
          <div className="bg-surface border border-white/10 rounded-xl px-4 py-6">
            <p className="text-sm text-zinc-400 text-center mb-4">
              Por enquanto, só exemplos de como uma frase pode ser. Você pode só olhar.
            </p>
            <div className="flex flex-col gap-2">
              {[
                { choice: 'jogar' as const, text: 'Mudei de cidade há 3 meses e ainda estou conhecendo o lugar.' },
                { choice: 'estudar' as const, text: 'Estou recomeçando e queria trocar ideia com quem também está.' },
                { choice: 'projeto' as const, text: 'Nova fase da vida por aqui. Alguém mais?' },
              ].map((example) => (
                <div key={example.text} className="flex items-center justify-between gap-3 bg-surface2/60 border border-white/5 rounded-lg px-3 py-2.5">
                  <p className="text-sm text-zinc-300">
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Exemplo · </span>
                    {example.text}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFormChoice(example.choice)
                      setFormMessage(example.text)
                      setShowForm(true)
                      setToast('Frase pronta. Ajuste do seu jeito e deixe sem nome.')
                      window.setTimeout(() => setToast(null), 5000)
                    }}
                    className="shrink-0 text-xs font-semibold text-violet border border-violet/40 hover:bg-violet/10 rounded-full px-3.5 py-2 transition-colors"
                  >
                    Eu também
                  </button>
                </div>
              ))}
            </div>
            <p className="text-xs text-zinc-500 text-center mt-4">
              Exemplo não é pessoa de verdade. Tocar em “Eu também” só prepara a sua frase.
            </p>
          </div>
        )}

        {items.map((item) => {
          const isConnecting = connectingId === item.id
          const isConnected = connectedId === item.id
          return (
            <div
              key={item.id}
              className={`flex items-center justify-between gap-3 bg-surface border rounded-xl px-4 py-3.5 transition-all ${
                isConnected ? 'ring-1 ring-emerald/40 border-white/10' : 'border-white/10'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-zinc-500 truncate">
                    Alguém em situação parecida · {timeAgo(item.created_at)}
                  </p>
                  <p className="text-sm text-white font-medium truncate">
                    "{item.message}" {CHOICE_EMOJI[item.choice]}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isConnecting || isConnected || !userId}
                onClick={() => toparDupla(item)}
                className={`shrink-0 text-xs font-semibold rounded-full px-3.5 py-2 transition-colors border ${
                  isConnected
                    ? 'text-emerald border-emerald/40 bg-emerald/10'
                    : 'text-violet border-violet/40 hover:bg-violet/10'
                } ${isConnecting || isConnected ? 'opacity-70 cursor-not-allowed' : ''}`}
              >
                {isConnected ? 'Sala aberta ✅' : isConnecting ? 'Conectando...' : 'Eu também — quero conversar'}
              </button>
            </div>
          )
        })}
      </div>

      {items.length > 0 && (
        <div ref={sentinelRef} className="py-6 text-center">
          {loadingMore ? (
            <p className="text-xs text-zinc-500">Buscando mais situações…</p>
          ) : hasMore ? (
            <button type="button" onClick={loadMore} className="text-xs font-semibold text-zinc-400 hover:text-white border border-white/10 rounded-full px-4 py-2 transition-colors">
              Ver mais situações
            </button>
          ) : (
            <p className="text-xs text-zinc-600">Você chegou ao fim por agora. Novas frases aparecem aqui.</p>
          )}
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-surface border border-emerald/30 text-sm text-white px-5 py-3 rounded-full shadow-2xl shadow-black/50 z-50 flex items-center gap-2">
          <span className="text-emerald">●</span> {toast}
        </div>
      )}
    </section>
  )
}
