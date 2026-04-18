-- Ensure UUID extension is available
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. payment_intents Table
CREATE TABLE IF NOT EXISTS payment_intents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    from_address VARCHAR(42) NOT NULL,
    to_address VARCHAR(42) NOT NULL,
    amount_wei NUMERIC(78,0) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    batch_id INTEGER, -- nullable
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. batches Table
CREATE TABLE IF NOT EXISTS batches (
    id SERIAL PRIMARY KEY,
    batch_index INTEGER UNIQUE NOT NULL,
    old_state_root VARCHAR(66), -- nullable
    new_state_root VARCHAR(66) NOT NULL,
    batch_hash VARCHAR(66) NOT NULL,
    tx_count INTEGER NOT NULL,
    relayer_address VARCHAR(42) NOT NULL,
    committed_at TIMESTAMPTZ, -- nullable
    tx_hash VARCHAR(66), -- nullable
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. deposits Table
CREATE TABLE IF NOT EXISTS deposits (
    id SERIAL PRIMARY KEY,
    user_address VARCHAR(42) NOT NULL,
    amount_wei NUMERIC(78,0) NOT NULL,
    tx_hash VARCHAR(66) NOT NULL,
    block_number INTEGER NOT NULL,
    indexed_at TIMESTAMPTZ DEFAULT NOW()
);