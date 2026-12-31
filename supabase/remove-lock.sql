-- TAKE THE LOCK OFF THE SHARED LOG INS. Belmont runs this in Supabase's SQL Editor, when the testing is over. Never run it for Belmont.
--
-- After this, "Forgot password" works again for these 7 log ins, and someone technical who is logged in can change the password again.
-- So first give all 7 a new password with new-tester-passwords.sql, which also logs the testers out.
-- It changes no password, no email and nothing else. Running it twice does no harm.

delete from private.shared_log_ins;

select 'Done. The lock is off.' as result, (select count(*) from private.shared_log_ins) as log_ins_still_locked;
