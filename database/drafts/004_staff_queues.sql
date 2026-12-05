-- Read-only staff queue policies. Apply only to dedicated staging after drafts 001-003.
begin;
-- Staff role is derived from protected account row; MFA assurance is signed by Auth.
create policy staff_review_queue on public.caregiver_applications for select to authenticated using(
 (select auth.jwt()->>'aal')='aal2' and status in ('pending','under_review')
 and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active and a.role in ('reviewer','admin','super_admin'))
);
create policy staff_dispatch_queue on public.care_requests for select to authenticated using(
 (select auth.jwt()->>'aal')='aal2' and status in ('requested','screening','awaiting_confirmation')
 and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active and a.role in ('dispatcher','admin','super_admin'))
);
create policy staff_support_queue on public.care_feedback for select to authenticated using(
 (select auth.jwt()->>'aal')='aal2' and status in ('submitted','reviewing')
 and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active and a.role in ('dispatcher','admin','super_admin'))
);
-- No new mutation grants or automatic approval.
commit;
