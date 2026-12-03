-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "candles_15m" (
    "symbol" TEXT NOT NULL,
    "open_time" TIMESTAMPTZ NOT NULL,
    "open" DECIMAL NOT NULL,
    "high" DECIMAL NOT NULL,
    "low" DECIMAL NOT NULL,
    "close" DECIMAL NOT NULL,
    "volume" DECIMAL NOT NULL,
    "quote_volume" DECIMAL NOT NULL,
    "trades" INTEGER NOT NULL,
    "collected_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "candles_15m_pkey" PRIMARY KEY ("symbol","open_time")
);

-- CreateIndex
CREATE INDEX "candles_15m_open_time_idx" ON "candles_15m"("open_time" DESC);


-- Not exposed through the Supabase REST API until policies are added.
-- Prisma connects as the postgres role, which bypasses RLS.
ALTER TABLE "candles_15m" ENABLE ROW LEVEL SECURITY;
