-- Pengingat bayar WhatsApp untuk order transfer yang belum dibayar (lib/checkout/pay-reminder.ts).
alter table orders add column if not exists pay_reminder_sent_at timestamptz;
alter table orders add column if not exists pay_reminder_tries int not null default 0;
