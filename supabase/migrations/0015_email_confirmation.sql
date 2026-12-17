-- Email confirmation for accounts created by phone or Google that add an email later.
insert into public.notification_templates (key, channel, subject, body) values
  ('email_confirmation.email', 'email', 'Confirm your email for Aisle & Arena',
   'Welcome to Aisle & Arena.\n\nYour confirmation code is {{code}}. It expires in 10 minutes.\n\nIf you didn''t create an account, ignore this email.')
on conflict (key) do nothing;
-- (The code is never put in the subject: subjects are kept in the delivery log.)
