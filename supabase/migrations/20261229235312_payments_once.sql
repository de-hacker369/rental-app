-- Step 6: a payment is never recorded twice, and receipt photos that were never sent can go away.

-- The form makes the id. Sending the same form again, after a lost answer, meets its own id and adds nothing.
grant insert (id) on public.payments to authenticated;

-- One waiting payment at a time is already a rule. These two also stop a second phone that sends the same payment
-- after the owner has answered. A payment marked "not received" can be sent again.
-- Mobile money gives each payment its own reference.
create unique index same_mobile_payment on public.payments (tenancy_id, method, upper(regexp_replace(reference, '\s', '', 'g')))
where corrects is null and status <> 'not received' and method in ('M-Pesa', 'Airtel');
create unique index same_other_payment on public.payments
  (tenancy_id, method, upper(regexp_replace(coalesce(reference, ''), '\s', '', 'g')), paid_on, amount)
where corrects is null and status <> 'not received' and method in ('Bank', 'Cash');

-- A photo that a payment uses stays forever. One that the tenant removed from the form, or never sent, can be deleted.
create function private.is_unsent_receipt(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.can_add_receipt(path) and not exists (select from public.payments where receipt_path = path)
$$;
revoke execute on function private.is_unsent_receipt(text) from public, anon;
grant execute on function private.is_unsent_receipt(text) to authenticated, service_role;
create policy "Tenants delete photos they never sent" on storage.objects for delete to authenticated
using (bucket_id = 'receipts' and private.is_unsent_receipt(name));

-- The photo of a payment must be a real file, sent before the payment.
create function private.check_receipt_photo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and new.receipt_path is not null and not exists (
    select from storage.objects where bucket_id = 'receipts' and name = new.receipt_path for key share
  ) then
    raise exception 'The receipt photo is missing' using errcode = 'foreign_key_violation';
  end if;
  return new;
end $$;
revoke execute on function private.check_receipt_photo() from public, anon;
grant execute on function private.check_receipt_photo() to service_role;
create trigger check_receipt_photo before insert on public.payments
for each row execute function private.check_receipt_photo();
