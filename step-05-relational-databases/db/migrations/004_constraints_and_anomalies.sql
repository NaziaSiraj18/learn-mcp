-- 004_constraints_and_anomalies.sql
-- Adds UNIQUE constraints required for 3NF integrity and seeds realistic
-- messy spreadsheet rows in staging.flat_sales so compare_designs shows real
-- 1NF/update/price-drift anomalies compared to the normalized tables.

-- UNIQUE constraints scoped by org_id (idempotent guards)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'customers_org_email_key'
    ) THEN
        ALTER TABLE customers
            ADD CONSTRAINT customers_org_email_key UNIQUE (org_id, customer_email);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'categories_org_name_key'
    ) THEN
        ALTER TABLE categories
            ADD CONSTRAINT categories_org_name_key UNIQUE (org_id, category_name);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'products_org_name_key'
    ) THEN
        ALTER TABLE products
            ADD CONSTRAINT products_org_name_key UNIQUE (org_id, product_name);
    END IF;
END $$;

-- Add realistic messy rows to staging.flat_sales (idempotent via NOT EXISTS):
-- 1) 1NF violation: multiple products packed into one cell
INSERT INTO staging.flat_sales (order_id, order_date, customer_name, customer_email, customer_city, product_name, category_name, unit_price, quantity, org_id)
SELECT 'ORD-004', '2026-02-05 11:00:00', 'Usman Tariq', 'usman@multanmart.pk', 'Multan', 'Basmati Rice 10kg, Sunflower Oil 5L', 'Grains, Oils', 40.00, 1, 'org_demo'
WHERE NOT EXISTS (SELECT 1 FROM staging.flat_sales WHERE org_id = 'org_demo' AND order_id = 'ORD-004');

-- 2) Update anomaly: Ali Khan moved / was entered with a different city on one order
INSERT INTO staging.flat_sales (order_id, order_date, customer_name, customer_email, customer_city, product_name, category_name, unit_price, quantity, org_id)
SELECT 'ORD-005', '2026-03-14 16:45:00', 'Ali Khan', 'ali@karachifoods.pk', 'Hyderabad', 'Basmati Rice 10kg', 'Grains', 26.50, 4, 'org_demo'
WHERE NOT EXISTS (SELECT 1 FROM staging.flat_sales WHERE org_id = 'org_demo' AND order_id = 'ORD-005');

-- 3) Additional order line with inconsistent category spelling (update anomaly)
INSERT INTO staging.flat_sales (order_id, order_date, customer_name, customer_email, customer_city, product_name, category_name, unit_price, quantity, org_id)
SELECT 'ORD-006', '2026-04-20 09:30:00', 'Sara Ahmed', 'sara@lahorespices.pk', 'Lahore', 'Red Chili Powder 1kg', 'Spice & Herbs', 9.00, 10, 'org_demo'
WHERE NOT EXISTS (SELECT 1 FROM staging.flat_sales WHERE org_id = 'org_demo' AND order_id = 'ORD-006');
