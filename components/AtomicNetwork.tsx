'use client'

// Rede atômica (Cold Start Problem): a menor rede que se sustenta.
// Aqui ela é uma situação só — quem mudou de cidade — e duas pessoas.
// Ninguém precisa ser "o primeiro" num lugar vazio e genérico:
// entra trazendo uma pessoa da mesma situação, ou deixa uma frase
// sem nome que fica esperando por ele, sem exposição.
const FALLBACK_URL = 'https://minha-dupla-two.vercel.app'

function inviteText() {
  const url =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : FALLBACK_URL
  return (
    'Lembrei de você. Estou numa roda pequena de quem mudou de cidade: ' +
    'cada um conta numa frase, sem nome, o que está vivendo. ' +
    'Se você se reconhecer, a gente conversa só se os dois aceitarem. ' +
    'Não precisa responder nada. Só olhar já basta: ' +
    url
  )
}

export default function AtomicNetwork() {
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(inviteText())}`

  return (
    <section className="relative z-10 max-w-5xl mx-auto px-6 pb-14">
      <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-white/50 text-center">
          Começamos pequeno, de propósito
        </p>
        <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-white text-center">
          A primeira roda é de quem mudou de cidade.
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-white/70 text-center">
          Rede grande e vazia não conecta ninguém. Por isso começamos com uma
          situação só: pouca gente, mas vivendo a mesma coisa. Duas pessoas
          bastam para a primeira conversa acontecer.
        </p>

        <div className="mt-8 grid sm:grid-cols-3 gap-4 text-center">
          <div className="rounded-2xl border border-white/10 bg-surface2/60 px-4 py-5">
            <p className="text-2xl mb-2">🏙️</p>
            <h3 className="font-bold text-white mb-1">Uma situação só</h3>
            <p className="text-sm text-zinc-400">
              Cidade nova primeiro. As outras rodas abrem depois, uma por vez.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-surface2/60 px-4 py-5">
            <p className="text-2xl mb-2">🤝</p>
            <h3 className="font-bold text-white mb-1">Não entre sozinho</h3>
            <p className="text-sm text-zinc-400">
              Traga uma pessoa que vive o mesmo. Quem chega acompanhado já
              encontra alguém.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-surface2/60 px-4 py-5">
            <p className="text-2xl mb-2">💬</p>
            <h3 className="font-bold text-white mb-1">A frase espera por você</h3>
            <p className="text-sm text-zinc-400">
              Sem nome e sem ficar esperando na página. Se alguém se
              reconhecer, vocês conversam.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto text-center rounded-full bg-emerald-500 px-6 py-3 text-base font-bold text-white transition hover:bg-emerald-400"
          >
            Trazer uma pessoa no WhatsApp
          </a>
          <a
            href="#mural"
            className="w-full sm:w-auto text-center rounded-full border border-white/20 px-6 py-3 text-base font-bold text-white transition hover:bg-white/10"
          >
            Ver a primeira roda
          </a>
        </div>
      </div>
    </section>
  )
}
