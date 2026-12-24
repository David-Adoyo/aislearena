-- 0016 made auth_email() service-only, but the transfers_read policy (0009) calls it for
-- signed-in users, so any ticket list with a pending transfer failed with "permission denied".
-- The function returns only the caller's own email, so signed-in users may call it.
revoke all on function public.auth_email() from public, anon;
grant execute on function public.auth_email() to authenticated;
