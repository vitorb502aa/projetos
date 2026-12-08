-- =====================================================================
-- Ateliê Lucrativo — 0005: armazenamento de imagens (Supabase Storage)
-- Pastas: <user_id>/<arquivo>. Cada usuária só grava na própria pasta.
--  - public-media: logotipos, capas e fotos de produtos (leitura pública
--    para o catálogo; nomes de arquivo aleatórios).
--  - private-media: referências das encomendas (somente a dona lê).
-- =====================================================================
do $do$
begin
  if not exists (select 1 from pg_namespace where nspname = 'storage') then
    raise notice 'Schema storage ausente: políticas de armazenamento ignoradas (ambiente de teste).';
    return;
  end if;

  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values
    ('public-media', 'public-media', true, 2097152, array['image/jpeg','image/png','image/webp']),
    ('private-media', 'private-media', false, 2097152, array['image/jpeg','image/png','image/webp'])
  on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

  execute $p$create policy "media_insert_own" on storage.objects for insert to authenticated
    with check (bucket_id in ('public-media','private-media')
      and (storage.foldername(name))[1] = auth.uid()::text and public.has_access())$p$;
  execute $p$create policy "media_update_own" on storage.objects for update to authenticated
    using (bucket_id in ('public-media','private-media') and (storage.foldername(name))[1] = auth.uid()::text and public.has_access())
    with check (bucket_id in ('public-media','private-media') and (storage.foldername(name))[1] = auth.uid()::text)$p$;
  execute $p$create policy "media_delete_own" on storage.objects for delete to authenticated
    using (bucket_id in ('public-media','private-media') and (storage.foldername(name))[1] = auth.uid()::text)$p$;
  execute $p$create policy "private_media_select_own" on storage.objects for select to authenticated
    using (bucket_id = 'private-media' and (storage.foldername(name))[1] = auth.uid()::text and public.has_access())$p$;
  execute $p$create policy "public_media_select_own" on storage.objects for select to authenticated
    using (bucket_id = 'public-media' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
end
$do$;
