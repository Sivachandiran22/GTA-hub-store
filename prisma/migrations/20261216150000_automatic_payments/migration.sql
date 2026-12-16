-- Automatic payments (Razorpay / PayPal). Additive only.
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "paymentRef" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "paidAmount" DOUBLE PRECISION;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "paidCurrency" TEXT;
CREATE INDEX IF NOT EXISTS "Order_paymentIntentId_idx" ON "Order"("paymentIntentId");
