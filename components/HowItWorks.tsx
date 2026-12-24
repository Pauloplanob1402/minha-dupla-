const STEPS = [
  {
    emoji: '💬',
    bg: 'bg-violet/15',
    title: 'Uma situação só para começar',
    text: 'A primeira roda é de quem mudou de cidade. Pouca gente, mas na mesma situação.',
  },
  {
    emoji: '🤝',
    bg: 'bg-pink/15',
    title: 'Você não fica esperando exposto',
    text: 'Deixe uma frase sem nome. Ela fica por 7 dias e você pode sair da página.',
  },
  {
    emoji: '🔒',
    bg: 'bg-emerald/15',
    title: 'Duas pessoas bastam',
    text: 'Quando alguém disser “eu também”, a conversa abre só com aceite dos dois.',
  },
]

export default function HowItWorks() {
  return (
    <section className="relative z-10 mx-auto max-w-[780px] px-5 py-10 border-t border-[#2a303b]">
      <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white text-left mb-10">
        Como funciona?
      </h2>

      <div className="grid sm:grid-cols-3 gap-6">
        {STEPS.map((step) => (
          <div key={step.title} className="text-left">
            <div className={`w-12 h-12 mx-auto rounded-2xl ${step.bg} flex items-stretch justify-start text-xl mb-3`}>
              {step.emoji}
            </div>
            <h3 className="font-display font-bold text-white mb-1">{step.title}</h3>
            <p className="text-sm text-zinc-500">{step.text}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
