-- Rent is paid for 3, 6 or 12 months at a time, never for 1 month.
alter table public.units drop constraint units_months_per_payment_check,
  add constraint units_months_per_payment_check check (months_per_payment in (3, 6, 12));
alter table public.tenancies drop constraint tenancies_months_per_payment_check,
  add constraint tenancies_months_per_payment_check check (months_per_payment in (3, 6, 12));
