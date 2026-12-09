-- Každý poukaz může mít vlastní věnování (dřív bylo jedno na celou objednávku).
ALTER TABLE vouchers ADD COLUMN dedication TEXT NOT NULL DEFAULT '';

UPDATE vouchers
SET dedication = (SELECT o.dedication FROM orders o WHERE o.id = vouchers.order_id)
WHERE dedication = '';
