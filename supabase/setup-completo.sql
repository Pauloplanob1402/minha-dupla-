-- ============================================================
-- ALGUÉM COMO EU — SQL COMPLETO PARA SUPABASE NOVO
-- Cole tudo de uma vez no SQL Editor do projeto NOVO e clique Run.
-- NÃO rode no Boletim nem no projetoyoutube.
-- Pode rodar de novo se der erro no meio: foi feito para não duplicar.
-- ============================================================


-- ===== supabase/schema.sql =====
-- ============================================================
-- DUOS — schema inicial do Supabase
-- Rode isso no SQL Editor do seu projeto Supabase (supabase.com/dashboard)
-- ============================================================

-- Extensão pra gerar UUIDs
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- PROFILES — estende auth.users com dados do app
-- ------------------------------------------------------------
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  display_name text not null default 'Sem nome',
  city text,
  vibe_points int not null default 0,
  streak_count int not null default 0,
  last_connection_date date,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;

drop policy if exists "Perfis são visíveis por todos" on profiles;
create policy "Perfis são visíveis por todos"
  on profiles for select
  using (true);

drop policy if exists "Usuário edita apenas o próprio perfil" on profiles;
create policy "Usuário edita apenas o próprio perfil"
  on profiles for update
  using (auth.uid() = id);

drop policy if exists "Usuário cria apenas o próprio perfil" on profiles;
create policy "Usuário cria apenas o próprio perfil"
  on profiles for insert
  with check (auth.uid() = id);

-- Cria o profile automaticamente quando um usuário se registra
-- (inclui login anônimo do Supabase Auth)
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, 'Visitante');
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ------------------------------------------------------------
-- INTENTIONS — os pedidos do Mural ao vivo
-- (display_name/city ficam duplicados aqui de propósito: o Realtime
-- do Supabase entrega a linha crua da tabela, sem joins, então
-- denormalizar evita uma query extra a cada novo item do mural)
-- ------------------------------------------------------------
create table if not exists intentions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  choice text not null check (choice in ('jogar', 'estudar', 'projeto')),
  message text not null,
  display_name text not null,
  city text,
  status text not null default 'open' check (status in ('open', 'matched', 'expired')),
  created_at timestamptz not null default now()
);

alter table intentions enable row level security;

drop policy if exists "Intenções abertas são visíveis por todos" on intentions;
create policy "Intenções abertas são visíveis por todos"
  on intentions for select
  using (true);

drop policy if exists "Usuário cria apenas suas próprias intenções" on intentions;
create policy "Usuário cria apenas suas próprias intenções"
  on intentions for insert
  with check (auth.uid() = user_id);

drop policy if exists "Usuário atualiza apenas suas próprias intenções" on intentions;
create policy "Usuário atualiza apenas suas próprias intenções"
  on intentions for update
  using (auth.uid() = user_id);

-- Habilita Realtime nessa tabela (necessário pro mural ao vivo)
do $$ begin alter publication supabase_realtime add table intentions; exception when duplicate_object then null; end $$;

-- ------------------------------------------------------------
-- ROOMS — a sala de conexão de 15 min quando alguém "topa" a dupla
-- ------------------------------------------------------------
create table if not exists rooms (
  id uuid primary key default gen_random_uuid(),
  intention_id uuid references intentions(id) on delete set null,
  user_a uuid references profiles(id) not null,
  user_b uuid references profiles(id) not null,
  started_at timestamptz not null default now(),
  ends_at timestamptz not null default (now() + interval '15 minutes'),
  status text not null default 'active' check (status in ('active', 'completed', 'cancelled'))
);

alter table rooms enable row level security;

drop policy if exists "Participantes veem suas próprias salas" on rooms;
create policy "Participantes veem suas próprias salas"
  on rooms for select
  using (auth.uid() = user_a or auth.uid() = user_b);

drop policy if exists "Qualquer usuário autenticado pode criar sala ao topar dupla" on rooms;
create policy "Qualquer usuário autenticado pode criar sala ao topar dupla"
  on rooms for insert
  with check (auth.uid() = user_a or auth.uid() = user_b);

-- ------------------------------------------------------------
-- POINTS_TRANSACTIONS — histórico de Vibe Points
-- ------------------------------------------------------------
create table if not exists points_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  amount int not null,
  reason text not null,
  created_at timestamptz not null default now()
);

alter table points_transactions enable row level security;

drop policy if exists "Usuário vê apenas suas próprias transações" on points_transactions;
create policy "Usuário vê apenas suas próprias transações"
  on points_transactions for select
  using (auth.uid() = user_id);

drop policy if exists "Usuário cria apenas suas próprias transações" on points_transactions;
create policy "Usuário cria apenas suas próprias transações"
  on points_transactions for insert
  with check (auth.uid() = user_id);

-- Função utilitária: credita pontos e atualiza o saldo do perfil
create or replace function public.add_vibe_points(p_user_id uuid, p_amount int, p_reason text)
returns void as $$
begin
  insert into points_transactions (user_id, amount, reason)
  values (p_user_id, p_amount, p_reason);

  update profiles
  set vibe_points = vibe_points + p_amount
  where id = p_user_id;
end;
$$ language plpgsql security definer;


-- ===== supabase/migration-cupid-mode.sql =====
-- ============================================================
-- DUOS — migração: Modo Cupido (convites e bônus em dobro)
-- Rode isso no SQL Editor do Supabase (é incremental, não apaga nada)
-- ============================================================

alter table profiles add column if not exists referred_by uuid references profiles(id);
alter table profiles add column if not exists cupid_bonus_claimed boolean not null default false;

-- Credita o bônus em dobro pra quem indicou, na primeira vez que a pessoa
-- indicada forma uma dupla. Só paga uma vez por pessoa indicada (trava
-- por cupid_bonus_claimed) e é seguro rodar em paralelo (lock de linha).
create or replace function public.claim_cupid_bonus(p_user_id uuid)
returns void as $$
declare
  v_referrer uuid;
  v_claimed boolean;
begin
  select referred_by, cupid_bonus_claimed into v_referrer, v_claimed
  from profiles
  where id = p_user_id
  for update;

  if v_referrer is not null and not v_claimed then
    update profiles set cupid_bonus_claimed = true where id = p_user_id;
    perform public.add_vibe_points(
      v_referrer,
      40,
      'Bônus Modo Cupido: amigo indicado formou a primeira dupla'
    );
  end if;
end;
$$ language plpgsql security definer;


-- ===== supabase/migration-messages.sql =====
-- ============================================================
-- DUOS — migração: chat de texto dentro da sala
-- Rode isso no SQL Editor do Supabase (é incremental, não apaga nada)
-- ============================================================

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references rooms(id) on delete cascade not null,
  user_id uuid references profiles(id) not null,
  content text not null,
  created_at timestamptz not null default now()
);

alter table messages enable row level security;

drop policy if exists "Participantes da sala veem as mensagens" on messages;
create policy "Participantes da sala veem as mensagens"
  on messages for select
  using (
    exists (
      select 1 from rooms
      where rooms.id = messages.room_id
      and (rooms.user_a = auth.uid() or rooms.user_b = auth.uid())
    )
  );

drop policy if exists "Participantes da sala podem enviar mensagens" on messages;
create policy "Participantes da sala podem enviar mensagens"
  on messages for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from rooms
      where rooms.id = messages.room_id
      and (rooms.user_a = auth.uid() or rooms.user_b = auth.uid())
    )
  );

-- Habilita Realtime nessa tabela (necessário pro chat ao vivo)
do $$ begin alter publication supabase_realtime add table messages; exception when duplicate_object then null; end $$;


-- ===== supabase/migration-rooms-realtime.sql =====
-- ============================================================
-- DUOS — migração: habilita Realtime na tabela rooms
-- Necessário pro RoomRedirector avisar quem postou o pedido
-- assim que alguém topa a dupla dele.
-- Rode isso no SQL Editor do Supabase.
-- ============================================================

do $$ begin alter publication supabase_realtime add table rooms; exception when duplicate_object then null; end $$;


-- ===== supabase/migration-chat-media.sql =====
-- ============================================================
-- DUOS — migração: fotos e vídeos no chat da sala
-- Rode isso no SQL Editor do Supabase
-- ============================================================

-- Marca o tipo de cada mensagem, pra saber se renderiza como texto,
-- imagem ou vídeo.
alter table messages add column if not exists message_type text not null default 'text'
  check (message_type in ('text', 'image', 'video'));

-- Cria o bucket de armazenamento pras mídias do chat (público pra leitura,
-- já que é conteúdo de uma conversa temporária de 15 min, sem necessidade
-- de link assinado).
insert into storage.buckets (id, name, public)
values ('chat-media', 'chat-media', true)
on conflict (id) do nothing;

-- Só quem participa da sala pode enviar arquivo pra ela.
-- (os arquivos são salvos com o caminho "room_id/nome-do-arquivo")
drop policy if exists "Participantes podem enviar mídia da própria sala" on storage.objects;
drop policy if exists "Participantes podem enviar mídia da própria sala" on storage.objects;
create policy "Participantes podem enviar mídia da própria sala"
  on storage.objects for insert
  with check (
    bucket_id = 'chat-media'
    and exists (
      select 1 from rooms
      where rooms.id::text = (storage.foldername(name))[1]
      and (rooms.user_a = auth.uid() or rooms.user_b = auth.uid())
    )
  );

-- Bucket é público, então qualquer um com o link vê a mídia (necessário
-- pra renderizar a imagem/vídeo na tela sem precisar de token).
drop policy if exists "Mídia do chat é pública pra leitura" on storage.objects;
drop policy if exists "Mídia do chat é pública pra leitura" on storage.objects;
create policy "Mídia do chat é pública pra leitura"
  on storage.objects for select
  using (bucket_id = 'chat-media');


-- ===== supabase/migration-silent-room.sql =====
-- ============================================================
-- DUOS — migração: Sala Silenciosa (4ª opção de intenção)
-- Rode isso no SQL Editor do Supabase
-- ============================================================

alter table intentions drop constraint if exists intentions_choice_check;
alter table intentions add constraint intentions_choice_check
  check (choice in ('jogar', 'estudar', 'projeto', 'silencio'));


-- ===== supabase/migration-reports-blocks.sql =====
-- ============================================================
-- DUOS — migração: denúncia e bloqueio de usuários
-- Rode isso no SQL Editor do Supabase
-- ============================================================

create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references profiles(id) not null,
  reported_id uuid references profiles(id) not null,
  room_id uuid references rooms(id) on delete set null,
  reason text not null,
  created_at timestamptz not null default now()
);

alter table reports enable row level security;

drop policy if exists "Usuário só cria denúncia em seu próprio nome" on reports;
create policy "Usuário só cria denúncia em seu próprio nome"
  on reports for insert
  with check (auth.uid() = reporter_id);

drop policy if exists "Usuário só vê as denúncias que ele mesmo fez" on reports;
create policy "Usuário só vê as denúncias que ele mesmo fez"
  on reports for select
  using (auth.uid() = reporter_id);

create table if not exists blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid references profiles(id) not null,
  blocked_id uuid references profiles(id) not null,
  created_at timestamptz not null default now(),
  unique (blocker_id, blocked_id)
);

alter table blocks enable row level security;

drop policy if exists "Usuário só bloqueia em seu próprio nome" on blocks;
create policy "Usuário só bloqueia em seu próprio nome"
  on blocks for insert
  with check (auth.uid() = blocker_id);

drop policy if exists "Usuário só vê sua própria lista de bloqueios" on blocks;
create policy "Usuário só vê sua própria lista de bloqueios"
  on blocks for select
  using (auth.uid() = blocker_id);

drop policy if exists "Usuário pode desfazer seus próprios bloqueios" on blocks;
create policy "Usuário pode desfazer seus próprios bloqueios"
  on blocks for delete
  using (auth.uid() = blocker_id);


-- ===== Aceite seguro: Eu também / Quero conversar =====
-- Fecha a situação, cria a sala e credita pontos numa transação só.
-- Impede duas pessoas aceitarem a mesma situação ao mesmo tempo.
create or replace function public.accept_intention(p_intention_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_room uuid;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  select user_id into v_owner
  from public.intentions
  where id = p_intention_id and status = 'open'
  for update;
  if v_owner is null then
    raise exception 'intention_not_open';
  end if;
  if v_owner = auth.uid() then
    raise exception 'own_intention';
  end if;
  update public.intentions set status = 'matched' where id = p_intention_id;
  insert into public.rooms (intention_id, user_a, user_b)
  values (p_intention_id, v_owner, auth.uid())
  returning id into v_room;
  perform public.add_vibe_points(auth.uid(), 20, 'Disse eu também no mural');
  perform public.add_vibe_points(v_owner, 20, 'Conexão formada a partir da sua situação');
  perform public.claim_cupid_bonus(auth.uid());
  perform public.claim_cupid_bonus(v_owner);
  return v_room;
end;
$$;
revoke all on function public.accept_intention(uuid) from public;
grant execute on function public.accept_intention(uuid) to authenticated;

-- Conferência rápida (opcional): deve listar as tabelas criadas
-- select table_name from information_schema.tables where table_schema='public' order by 1;
