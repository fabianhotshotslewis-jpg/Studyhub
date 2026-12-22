# Study Hub

Personal learning hub for postgraduate study: courses, assignments, notes, flashcards, quizzes, an AI tutor, dissertation research tools, citations, media, a weekly planner and more.

- **Web app:** https://fabianhotshotslewis-jpg.github.io/Studyhub/ (installable from Chrome: ⋮ → Add to Home screen / Install app)
- **Windows:** download **StudyHub-Setup.exe** from the [Releases page](https://github.com/fabianhotshotslewis-jpg/Studyhub/releases). It updates itself from this repository.
- **Android:** download **StudyHub.apk** from the newest "Study Hub Android build" release on the [Releases page](https://github.com/fabianhotshotslewis-jpg/Studyhub/releases).

## One-time setup

### 1. Turn on GitHub Pages
Repository **Settings → Pages → Build and deployment**: Source **Deploy from a branch**, Branch **main**, folder **/ (root)** → Save.

### 2. Cloud sync (Supabase, same project as TALLYMARK)
Run in Supabase → **SQL Editor** (safe to run again if you're not sure it ran):

```sql
create table if not exists public.studyhub_docs (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key text not null,
  d jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.studyhub_docs enable row level security;
drop policy if exists "studyhub own select" on public.studyhub_docs;
drop policy if exists "studyhub own insert" on public.studyhub_docs;
drop policy if exists "studyhub own update" on public.studyhub_docs;
drop policy if exists "studyhub own delete" on public.studyhub_docs;
create policy "studyhub own select" on public.studyhub_docs for select using (auth.uid() = user_id);
create policy "studyhub own insert" on public.studyhub_docs for insert with check (auth.uid() = user_id);
create policy "studyhub own update" on public.studyhub_docs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "studyhub own delete" on public.studyhub_docs for delete using (auth.uid() = user_id);

-- private storage for PDFs (textbooks and papers)
insert into storage.buckets (id, name, public) values ('studyhub-files', 'studyhub-files', false) on conflict (id) do nothing;
drop policy if exists "studyhub files read" on storage.objects;
drop policy if exists "studyhub files insert" on storage.objects;
drop policy if exists "studyhub files delete" on storage.objects;
create policy "studyhub files read" on storage.objects for select to authenticated using (bucket_id = 'studyhub-files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "studyhub files insert" on storage.objects for insert to authenticated with check (bucket_id = 'studyhub-files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "studyhub files delete" on storage.objects for delete to authenticated using (bucket_id = 'studyhub-files' and (storage.foldername(name))[1] = auth.uid()::text);
```

Then in the app: **More → Backup & settings → Sign in** (the same email and password as TALLYMARK works). Each person can read and write only their own data.

### 3. AI
Get a free Gemini key at https://aistudio.google.com/apikey and paste it in **More → Backup & settings → AI**. The key stays on that device (enter it once on the phone and once on the computer).

Optional: a YouTube Data API key in the same place shows real videos in **Research → Media**.

## Builds
- Windows: builds automatically when `desktop/` or the icons change, or run **Build Windows app** from the Actions tab. Page updates reach the installed app automatically, so a new installer is rarely needed.
- Android: builds automatically when the icons or the Android workflow change, or run **Build Android APK** from the Actions tab. The APK always loads the live web app, so it updates itself.
