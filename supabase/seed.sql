-- PLACEHOLDER knowledge records only. Replace with text copied from the CURRENT official
-- documents (and set source_status = 'current') after a human has verified them.
-- Do not add deadlines, SLAs, phone numbers, complaint codes or rules that were not copied
-- from the cited official document.

with s as (
  insert into public.knowledge_sources (organization, title, url, source_status, topic_tags, excerpt)
  values
  ('Nigerian Communications Commission (NCC)',
   '[Placeholder — verify] Consumer complaint escalation guidance',
   'https://ncc.gov.ng', 'needs_review',
   array['regulator','complaint','escalation'],
   'Placeholder. Replace with text copied from the current official NCC document on consumer complaints.'),
  ('Nigerian Communications Commission (NCC)',
   '[Placeholder — verify] SIM registration and replacement guidance',
   'https://ncc.gov.ng', 'needs_review',
   array['sim','replacement','provider','identity'],
   'Placeholder. Replace with text copied from the current official NCC document on SIM registration and replacement.')
  returning id, title
)
insert into public.knowledge_chunks (source_id, section, chunk_text, topic_tags)
select s.id,
  'Placeholder section',
  case when s.title like '%complaint%' then
    'Placeholder passage about consumer complaint escalation to the regulator once a provider complaint route has been tried. This text must be replaced with wording copied from the current official document before it is relied on. Complaint escalation regulator provider reference.'
  else
    'Placeholder passage about SIM replacement and registration guidance. This text must be replaced with wording copied from the current official document before it is relied on. SIM replacement provider identity registration unauthorized.'
  end,
  case when s.title like '%complaint%' then array['complaint','escalation'] else array['sim','replacement'] end
from s;
