-- New Supabase projects require explicit table grants for the Data API.
-- The signed-in routes use the authenticated role and the existing RLS policies.
grant select, insert, update, delete on table
  public.incidents,
  public.evidence,
  public.extracted_facts,
  public.recovery_actions,
  public.identity_dependencies
to authenticated;

grant select, insert, delete on table public.incident_events to authenticated;
grant select, insert, update on table public.complaint_drafts to authenticated;
grant select on table public.knowledge_sources, public.knowledge_chunks to authenticated;
grant insert on table public.audit_events to authenticated;
