alter table public.orders
add column if not exists settlement_amount numeric(12, 2);

update public.orders
set settlement_amount = coalesce(settlement_amount, selling_price)
where settlement_amount is null;
