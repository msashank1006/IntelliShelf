-- IntelliShelf Phase 2 — Storage Buckets & Policies

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('book-covers', 'book-covers', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('library-assets', 'library-assets', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']),
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Book covers: public read, librarian-only write/delete
create policy "Public read book covers"
  on storage.objects for select
  using (bucket_id = 'book-covers');

create policy "Librarians manage book covers"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'book-covers' and public.is_librarian());

create policy "Librarians update book covers"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'book-covers' and public.is_librarian())
  with check (bucket_id = 'book-covers' and public.is_librarian());

create policy "Librarians delete book covers"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'book-covers' and public.is_librarian());

-- Library assets: public read, librarian-only write/delete
create policy "Public read library assets"
  on storage.objects for select
  using (bucket_id = 'library-assets');

create policy "Librarians manage library assets"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'library-assets' and public.is_librarian())
  with check (bucket_id = 'library-assets' and public.is_librarian());

-- User avatars: public read, owner-scoped upload/update/delete under <uid>/...
create policy "Public read avatars"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Users manage own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users update own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users delete own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
