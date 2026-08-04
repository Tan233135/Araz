-- Araz Marketplace — local PostgreSQL setup.
-- Run as the postgres superuser:  sudo -u postgres psql -f backend/scripts/db_setup.sql
-- Values must match backend/.env (DB_NAME / DB_USER / DB_PASSWORD).

DO
$$
BEGIN
   IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'araz') THEN
      CREATE ROLE araz LOGIN PASSWORD 'araz_dev_pw';
   END IF;
END
$$;

-- Django test runner needs CREATEDB on the app role.
ALTER ROLE araz CREATEDB;

SELECT 'CREATE DATABASE araz_marketplace OWNER araz'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'araz_marketplace')\gexec

GRANT ALL PRIVILEGES ON DATABASE araz_marketplace TO araz;
