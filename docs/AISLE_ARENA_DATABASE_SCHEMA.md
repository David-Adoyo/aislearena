# Aisle & Arena — Database schema

*Generated from `supabase/migrations/` on 24 December 2026. The migrations are the source of truth; this is the map.*

Postgres on Supabase (project `aislearenaevents`, Paris region). Every table in `public` has row-level security; payment, ticket and ledger writes go through `security definer` functions that only the server role may call. Secrets and sign-in codes live in the `private` schema, which is not exposed through the Supabase API.

## Key rules enforced by the database

- **No overselling:** ticket inventory is held in `inventory_holds` and confirmed in one transaction; a sold-out tier refuses new holds.
- **No double bookings:** `resource_blocks` has an exclusion constraint (`resource_id with =, period with &&`) for held, confirmed and manual blocks.
- **Balanced money:** every `ledger_journals` row must balance its `ledger_entries` to zero; entries are never updated or deleted.
- **Idempotency:** payment webhooks are stored once per provider event (`payment_webhook_events`); booking and order creation return the existing record on a repeated request.
- **Verified reviews only:** a review must reference a completed booking or a ticket order (`num_nonnulls(booking_id, ticket_order_id) = 1`), one per booking.
- **Single-use tickets:** `tickets.credential_version` and `ticket_scans` reject a second admission and any scan of a refunded or transferred ticket.

## Tables by migration

### 0001_foundation.sql
Tables: `auth.users`, `public.platform_settings`, `public.audit_logs`, `public.feature_flags`

Functions: `auth.uid`, `private.forbid_mutation`, `private.reject_demo_in_production`, `private.touch_updated_at`, `public.app_environment`, `public.audit`, `public.setting_int`, `public.setting`

### 0002_identity.sql
Tables: `public.profiles`, `public.organisations`, `public.organisation_capabilities`, `public.vendor_profiles`, `public.organiser_profiles`, `public.memberships`, `public.platform_staff`, `public.verification_cases`, `public.verification_documents`, `private.sign_in_codes`

Functions: `public.create_organisation`, `public.decide_verification`, `public.has_capability`, `public.is_org_member`, `public.is_platform_staff`

### 0003_catalogue_bookings.sql
Tables: `public.listings`, `public.packages`, `public.media_assets`, `public.event_projects`, `public.project_collaborators`, `public.enquiries`, `public.quotations`, `public.quotation_versions`, `public.quotation_items`, `public.booking_groups`, `public.bookings`, `public.booking_status_history`, `public.payment_schedule_items`, `public.resources`, `public.resource_blocks`, `public.stock_items`, `public.stock_reservations`

Functions: `private.booking_guard`, `private.booking_transition_allowed`, `private.enquiry_guard`, `private.enquiry_transition_allowed`, `public.accept_quotation`, `public.has_project_permission`, `public.reserve_stock`, `public.send_quotation`

### 0004_workspace.sql
Tables: `public.checklist_templates`, `public.project_tasks`, `public.budget_lines`, `public.project_documents`, `public.project_schedule_items`, `public.guests`, `public.inspiration_items`

Functions: `public.accept_project_invite`, `public.apply_checklist_template`

### 0005_ticketing.sql
Tables: `public.public_events`, `public.inventory_pools`, `public.ticket_types`, `public.promo_codes`, `public.ticket_orders`, `public.ticket_order_items`, `public.inventory_holds`, `public.tickets`, `public.ticket_transfers`, `public.gates`, `public.gate_staff`, `public.scanner_devices`, `public.ticket_scans`, `public.event_announcements`, `public.waitlist_entries`, `public.seats`, `public.seat_allocations`, `public.offline_packs`

Functions: `public.accept_ticket_transfer`, `public.check_in_ticket`, `public.create_ticket_order`, `public.fulfil_ticket_order`, `public.is_gate_staff`, `public.pass_out_ticket`, `public.release_expired_holds`, `public.review_event`

### 0006_payments_ledger.sql
Tables: `public.payment_intents`, `public.payments`, `public.payment_webhook_events`, `public.fee_rules`, `public.tax_rules`, `public.ledger_accounts`, `public.ledger_journals`, `public.ledger_entries`, `public.refunds`, `public.chargebacks`, `public.payout_accounts`, `public.payout_batches`, `public.payouts`, `public.reconciliation_imports`, `public.reconciliation_matches`, `public.reconciliation_exceptions`, `public.invoices`, `public.invoice_lines`

Functions: `private.check_journal_balanced`, `public.post_journal`, `public.reverse_journal`, `public.set_payout_account`

### 0007_trust_messaging_monetisation.sql
Tables: `public.conversations`, `public.conversation_participants`, `public.messages`, `public.notification_templates`, `public.notifications`, `public.notification_preferences`, `public.consents`, `public.reviews`, `public.review_replies`, `public.reports`, `public.disputes`, `public.dispute_evidence`, `public.risk_signals`, `public.plans`, `public.entitlements`, `public.subscriptions`, `public.promotions`, `public.ai_requests`

Functions: `private.enforce_listing_limit`, `public.entitlement`, `public.is_conversation_participant`, `public.open_dispute`, `public.submit_review`

### 0008_jobs_sandbox.sql
Tables: `private.sandbox_charges`

Functions: `private.reject_sandbox_in_production`

### 0009_auth_email_helper.sql

Functions: `public.auth_email`

### 0010_offline_checkin.sql

Functions: `public.check_in_ticket_offline`, `public.record_offline_conflict`, `public.record_offline_pack`, `public.register_offline_device`

### 0011_reserved_seating.sql

Functions: `private.carry_seat_on_transfer`, `public.assign_order_seats`, `public.check_in_ticket`, `public.create_seat_block`, `public.fulfil_ticket_order`, `public.hold_order_seats`, `public.release_expired_holds`, `public.seat_label`

### 0012_media.sql
Tables: `private.media_blobs`

### 0013_phone_google_mfa.sql
Tables: `private.identities`, `private.mfa_factors`, `private.mfa_recovery_codes`

### 0014_billing_promotions.sql
Tables: `public.subscription_invoices`, `public.promotion_prices`, `public.promotion_orders`

Functions: `private.apply_promotion_order`, `private.apply_subscription_invoice`, `public.entitlement`, `public.sweep_billing`

### 0015_email_confirmation.sql
Changes to existing objects (columns, grants, policies).

### 0016_function_privileges.sql
Changes to existing objects (columns, grants, policies).

### 0017_function_search_path.sql
Changes to existing objects (columns, grants, policies).

### 0018_vendor_ticket_sales.sql

Functions: `public.enable_ticket_sales`

### 0019_event_recap_photos.sql
Changes to existing objects (columns, grants, policies).
