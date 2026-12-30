-- Step 10: a cost is never saved twice, and its date cannot be in the future.

-- The form makes the id. Sending the same form again, after a lost answer, meets its own id and adds nothing.
grant insert (id) on public.costs to authenticated;

-- The real day in Dar es Salaam. The app also refuses every day after the demo date.
create function private.check_cost_date() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.spent_on > (now() at time zone 'Africa/Dar_es_Salaam')::date then
    raise exception 'The date of a cost is in the future' using errcode = 'check_violation';
  end if;
  return new;
end $$;
revoke execute on function private.check_cost_date() from public, anon;
grant execute on function private.check_cost_date() to authenticated, service_role;
create trigger check_cost_date before insert or update of spent_on on public.costs
for each row execute function private.check_cost_date();
