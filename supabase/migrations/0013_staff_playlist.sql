begin;
drop policy if exists scripts_storage_update_staff on storage.objects;
drop policy if exists scripts_storage_delete_staff on storage.objects;
drop policy if exists notice_files_delete_staff on storage.objects;
drop policy if exists ihbs_files_delete_regular on storage.objects;
create policy ihbs_files_delete_regular on storage.objects for delete to authenticated
  using (bucket_id in ('scripts','notice-files') and (select public.is_regular_staff()));

-- 수습국원은 기존 첨부를 실제로 업로드된 파일로만 교체할 수 있다.
create or replace function public.guard_script_replacement()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not public.is_regular_staff()
     and old.file_path is not null and new.file_path is distinct from old.file_path
     and not exists(select from storage.objects where bucket_id='scripts' and name=new.file_path) then
    raise exception 'regular_only' using errcode='42501';
  end if;
  return new;
end;
$$;
revoke all on function public.guard_script_replacement() from public, anon, authenticated;
drop trigger if exists guard_script_replacement on public.scripts;
create trigger guard_script_replacement before update of file_path on public.scripts
  for each row execute function public.guard_script_replacement();

-- 모든 일괄 저장은 아래 함수로만 수행. 날짜 전체 삭제는 정국원부터.
drop policy if exists playlists_write_staff on public.playlists;
drop policy if exists playlists_delete_regular on public.playlists;
create policy playlists_delete_regular on public.playlists for delete to authenticated
  using ((select public.is_regular_staff()));

create or replace function public.save_playlist_day(
  p_date date, p_original date, p_ids uuid[], p_songs jsonb
) returns void language plpgsql security definer set search_path = '' as $$
declare
  current_ids uuid[];
  old_rows public.playlists[];
begin
  if not public.is_active_staff() then
    raise exception 'staff_only' using errcode = '42501';
  end if;
  if p_date is null or not isfinite(p_date) or jsonb_typeof(p_songs) is distinct from 'array'
     or jsonb_array_length(p_songs) not between 1 and 20 then
    raise exception 'invalid_playlist';
  end if;
  -- 짧은 저장 동안 다른 쓰기만 직렬화. 학생 조회는 계속 허용.
  lock table public.playlists in share row exclusive mode;
  if p_original is not null then
    select array_agg(id order by id), array_agg(p order by display_order)
      into current_ids, old_rows from public.playlists p where broadcast_date = p_original;
    if current_ids is null or current_ids <> array(select unnest(p_ids) order by 1) then
      raise exception 'playlist_changed';
    end if;
    delete from public.playlists where broadcast_date = p_original;
  end if;
  if exists(select from public.playlists where broadcast_date = p_date) then
    raise exception 'playlist_exists';
  end if;
  insert into public.playlists(broadcast_date,broadcast_title,host,song_title,artist,external_url,display_order,description)
  select p_date, song->>'broadcast_title', song->>'host', song->>'song_title', song->>'artist',
         song->>'external_url', n,
         (select o.description from unnest(old_rows) o
           where o.song_title = song->>'song_title' and o.artist = song->>'artist' limit 1)
    from jsonb_array_elements(p_songs) with ordinality as s(song,n);
end;
$$;
revoke all on function public.save_playlist_day(date,date,uuid[],jsonb) from public, anon;
grant execute on function public.save_playlist_day(date,date,uuid[],jsonb) to authenticated;
commit;
