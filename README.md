# Alguém Como Eu

O que você está vivendo, alguém também está. Conte em uma frase,
sem mostrar seu nome, e converse só com aceite dos dois.
Sem rótulo de solidão e sem pedir para ninguém ser o primeiro:
a primeira tela é leve, os exemplos são marcados como exemplo
e a identidade só aparece na conversa, depois do aceite.

Next.js + Tailwind no front, Supabase (Postgres + Auth + Realtime) no back.
Engenharia reaproveitada do DUOS: mural ao vivo, pareamento, sala privada
com chat/chamada, denúncia e bloqueio, login anônimo + magic link.

## Supabase novo (passo a passo)

1. Crie um projeto NOVO no Supabase. Não use o Boletim nem o projetoyoutube.
2. Authentication > Providers: ligue **Anonymous Sign-ins** e **Email**.
3. SQL Editor: cole tudo de `supabase/setup-completo.sql` e clique **Run**.
   É um arquivo só, com todas as tabelas, segurança, realtime, chat,
   mídia, denúncia/bloqueio e o aceite seguro `accept_intention`.
   Pode rodar de novo se der erro no meio.
4. Settings > API: copie **Project URL** e **anon public key**.
   Nunca mande essas chaves no chat. Cole só na Vercel.
5. Vercel > projeto minha-dupla > Settings > Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = anon public key
6. Vercel > Deployments > Redeploy.
7. Supabase > Authentication > URL Configuration:
   - Site URL: `https://minha-dupla-two.vercel.app`
   - Redirect URL: `https://minha-dupla-two.vercel.app/auth/callback`
8. Teste em duas abas: aba 1 posta uma situação, aba 2 clica
   "Eu também — quero conversar", os dois caem na sala.

## Local

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

Preencha `.env.local` com a URL e a chave anon do projeto novo.
