export default function Footer() {
  return (
    <footer className="relative z-10 border-t border-[#2a303b]">
      <div className="mx-auto max-w-[780px] px-5 py-8 flex flex-col items-start gap-3 text-left">
        <div className="flex items-start gap-5 text-xs text-zinc-500">
          <a href="/termos" className="hover:text-zinc-300 transition-colors">
            Termos de Uso
          </a>
          <a href="/privacidade" className="hover:text-zinc-300 transition-colors">
            Privacidade
          </a>
        </div>
        <p className="text-xs text-zinc-600">
          Uso exclusivo para maiores de 18 anos. Conexões 100% digitais.
        </p>
        <p className="text-xs text-zinc-700">© 2026 Alguém Como Eu</p>
      </div>
    </footer>
  )
}
