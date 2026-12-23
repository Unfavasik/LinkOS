-- Allow LinkOS managers/admins to propagate template improvements (layout, theme,
-- colors, fonts, section headings, and optionally cover media) to all existing
-- user websites built from that template, while preserving each merchant's own
-- business name, slug, contact details, products, and orders.

create or replace function public.admin_sync_template_to_websites(
  p_template_id text,
  p_sync_design boolean default true,
  p_sync_headings boolean default true,
  p_sync_media boolean default false
)
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_tpl public.templates;
  v_updated integer := 0;
  v_theme_mode text;
  v_text_colors jsonb;
  v_custom_texts jsonb;
begin
  if not public.is_linkos_manager() then
    raise exception 'Admin access required to sync template improvements.'
      using errcode = '42501';
  end if;

  select * into v_tpl
    from public.templates
   where id = p_template_id
   limit 1;

  if not found then
    raise exception 'Template % not found.', p_template_id
      using errcode = 'P0002';
  end if;

  v_theme_mode := nullif(pg_catalog.btrim(coalesce(v_tpl.services ->> 'theme_mode', '')), '');
  v_text_colors := case
    when jsonb_typeof(v_tpl.services -> 'text_colors') = 'object' then v_tpl.services -> 'text_colors'
    else null
  end;
  v_custom_texts := case
    when jsonb_typeof(v_tpl.services -> 'custom_texts') = 'object' then v_tpl.services -> 'custom_texts'
    else null
  end;

  update public.websites w
     set content = (
       coalesce(w.content, '{}'::jsonb)
       || case
            when p_sync_design then jsonb_strip_nulls(jsonb_build_object(
              'layout', v_tpl.layout,
              'theme', v_tpl.theme,
              'accent_color', v_tpl.accent_color,
              'button_style', v_tpl.button_style,
              'font_family', v_tpl.font_family,
              'theme_mode', v_theme_mode,
              'text_colors', v_text_colors
            ))
            else '{}'::jsonb
          end
       || case
            when p_sync_headings and v_custom_texts is not null then
              jsonb_build_object(
                'custom_texts',
                coalesce(w.content -> 'custom_texts', '{}'::jsonb) || v_custom_texts
              )
            else '{}'::jsonb
          end
       || case
            when p_sync_media and nullif(pg_catalog.btrim(coalesce(v_tpl.cover_url, '')), '') is not null then
              jsonb_build_object('cover_url', v_tpl.cover_url)
            else '{}'::jsonb
          end
     ),
     updated_at = now()
   where w.template_id = p_template_id;

  get diagnostics v_updated = row_count;
  return v_updated;
end;
$function$;

revoke all on function public.admin_sync_template_to_websites(text, boolean, boolean, boolean) from public, anon;
grant execute on function public.admin_sync_template_to_websites(text, boolean, boolean, boolean) to authenticated;
