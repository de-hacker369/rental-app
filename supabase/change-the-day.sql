-- CHANGE THE DAY. Belmont runs this in Supabase's SQL Editor, to see the app on a later day.
--
-- Type the day in the next line, as year-month-day, and tap Run. It shows the new day.
-- It changes the day for everyone who uses the app, so do it when nobody else is testing.
-- "Put sample data back" sets the day back to 29 December 2026.
-- It refuses when the app uses the real day, so nobody can use it by mistake after real people come.

with wanted as (select date '2027-02-02' as day),
changed as (
  update private.settings set app_day = day from wanted
  where app_day is not null and day between '2026-12-29' and '2028-12-31'
  returning app_day
)
select coalesce((select 'The app now thinks that it is ' || to_char(app_day, 'FMDD FMMonth YYYY') from changed),
  case when (select app_day from private.settings) is null then 'Nothing changed. The app uses the real day.'
    else 'Nothing changed. Choose a day from 29 December 2026 to 31 December 2028.' end) as answer;
