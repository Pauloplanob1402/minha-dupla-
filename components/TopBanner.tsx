export default function TopBanner() {
  return (
    <div className="bg-gradient-to-r from-violet/20 via-pink/20 to-violet/20 border-b border-white/10 py-2.5 px-4 text-center text-xs sm:text-sm text-zinc-300">
      <span className="inline-flex items-center gap-1.5">
        <span className="text-base">🤝</span>
        <span>
          Você não é o único.{' '}
          <strong>Alguém está vivendo a mesma situação que você.</strong>
        </span>
      </span>
    </div>
  )
}
