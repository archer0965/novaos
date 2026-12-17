-- External satellite checkouts (阿卦 LINE userId) have no hub profile.
-- Persist the pending order so ECPay callback can fulfill by MerchantTradeNo.
create table if not exists public.satellite_external_orders (
  merchant_trade_no text primary key,
  module text not null,
  plan text not null,
  months integer not null default 1,
  amount integer not null,
  external_user_id text not null,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists satellite_external_orders_external_user_id_idx
  on public.satellite_external_orders (external_user_id);

alter table public.satellite_external_orders enable row level security;
