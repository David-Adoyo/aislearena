-- Pin search_path on trigger/helper functions (Supabase advisor: function_search_path_mutable).
alter function private.booking_guard() set search_path = public, pg_temp;
alter function private.booking_transition_allowed(f booking_status, t booking_status) set search_path = public, pg_temp;
alter function private.check_journal_balanced() set search_path = public, pg_temp;
alter function private.enforce_listing_limit() set search_path = public, pg_temp;
alter function private.enquiry_guard() set search_path = public, pg_temp;
alter function private.enquiry_transition_allowed(f enquiry_status, t enquiry_status) set search_path = public, pg_temp;
alter function private.forbid_mutation() set search_path = public, pg_temp;
alter function private.reject_demo_in_production() set search_path = public, pg_temp;
alter function private.reject_sandbox_in_production() set search_path = public, pg_temp;
alter function private.touch_updated_at() set search_path = public, pg_temp;
