-- 001_flat_sales.sql
-- Staging flat sales table for Step 05
CREATE SCHEMA IF NOT EXISTS staging;

CREATE TABLE IF NOT EXISTS staging.flat_sales (
    order_id VARCHAR(50),
    order_date TIMESTAMP,
    customer_name VARCHAR(100),
    customer_email VARCHAR(100),
    customer_city VARCHAR(100),
    product_name VARCHAR(100),
    category_name VARCHAR(100),
    unit_price NUMERIC(10,2),
    quantity INT,
    org_id VARCHAR(50)
);

-- Seed some flat sales data for demo org
INSERT INTO staging.flat_sales (order_id, order_date, customer_name, customer_email, customer_city, product_name, category_name, unit_price, quantity, org_id)
VALUES
('ORD-001', '2026-01-10 10:00:00', 'Ali Khan', 'ali@karachifoods.pk', 'Karachi', 'Basmati Rice 10kg', 'Grains', 25.00, 2, 'org_demo'),
('ORD-002', '2026-01-12 14:30:00', 'Sara Ahmed', 'sara@lahorespices.pk', 'Lahore', 'Red Chili Powder 1kg', 'Spices', 8.50, 5, 'org_demo'),
('ORD-003', '2026-01-15 09:15:00', 'Ali Khan', 'ali@karachifoods.pk', 'Karachi', 'Sunflower Oil 5L', 'Oils', 15.00, 3, 'org_demo');
