-- Add missing columns to users table (if they don't exist)
-- Run this in your local PostgreSQL database

-- Add authoritytype column (lowercase as PostgreSQL converts unquoted identifiers to lowercase)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='users' AND column_name='authoritytype') THEN
        ALTER TABLE users ADD COLUMN authoritytype VARCHAR(10);
        RAISE NOTICE 'Column authoritytype added';
    ELSE
        RAISE NOTICE 'Column authoritytype already exists';
    END IF;
END $$;

-- Add website column
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='users' AND column_name='website') THEN
        ALTER TABLE users ADD COLUMN website VARCHAR(500);
        RAISE NOTICE 'Column website added';
    ELSE
        RAISE NOTICE 'Column website already exists';
    END IF;
END $$;

-- Add facebook column
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='users' AND column_name='facebook') THEN
        ALTER TABLE users ADD COLUMN facebook VARCHAR(500);
        RAISE NOTICE 'Column facebook added';
    ELSE
        RAISE NOTICE 'Column facebook already exists';
    END IF;
END $$;

-- Add googleid column (if it doesn't exist)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='users' AND column_name='googleid') THEN
        ALTER TABLE users ADD COLUMN googleid VARCHAR(255) UNIQUE;
        RAISE NOTICE 'Column googleid added';
    ELSE
        RAISE NOTICE 'Column googleid already exists';
    END IF;
END $$;

-- Add passwordresettoken, passwordresetexpires, emailchangetoken, emailchangeexpires, newemail columns
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='users' AND column_name='passwordresettoken') THEN
        ALTER TABLE users ADD COLUMN passwordresettoken VARCHAR(255);
        RAISE NOTICE 'Column passwordresettoken added';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='users' AND column_name='passwordresetexpires') THEN
        ALTER TABLE users ADD COLUMN passwordresetexpires TIMESTAMP;
        RAISE NOTICE 'Column passwordresetexpires added';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='users' AND column_name='emailchangetoken') THEN
        ALTER TABLE users ADD COLUMN emailchangetoken VARCHAR(255);
        RAISE NOTICE 'Column emailchangetoken added';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='users' AND column_name='emailchangeexpires') THEN
        ALTER TABLE users ADD COLUMN emailchangeexpires TIMESTAMP;
        RAISE NOTICE 'Column emailchangeexpires added';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='users' AND column_name='newemail') THEN
        ALTER TABLE users ADD COLUMN newemail VARCHAR(255);
        RAISE NOTICE 'Column newemail added';
    END IF;
END $$;

-- Note: PostgreSQL converts unquoted column names to lowercase
-- So 'authoritytype' in the database matches 'authoritytype' in queries
