-- Capability: membership (openspec/specs/membership/spec.md). Change vice-lead: the vice lead role.
-- Its own migration: a new enum value cannot be used in the transaction that adds it.
alter type public.member_role add value if not exists 'vice_lead';
