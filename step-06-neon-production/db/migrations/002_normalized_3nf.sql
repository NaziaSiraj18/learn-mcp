-- 002_normalized_3nf.sql
-- Normalized 3NF tables for Step 05

CREATE TABLE IF NOT EXISTS customers (
    org_id VARCHAR(50) NOT NULL,
    customer_id VARCHAR(50) NOT NULL,
    customer_name VARCHAR(100) NOT NULL,
    customer_email VARCHAR(100) NOT NULL,
    customer_city VARCHAR(100) NOT NULL,
    PRIMARY KEY (org_id, customer_id)
);

CREATE TABLE IF NOT EXISTS categories (
    org_id VARCHAR(50) NOT NULL,
    category_id VARCHAR(50) NOT NULL,
    category_name VARCHAR(100) NOT NULL,
    PRIMARY KEY (org_id, category_id)
);

CREATE TABLE IF NOT EXISTS products (
    org_id VARCHAR(50) NOT NULL,
    product_id VARCHAR(50) NOT NULL,
    product_name VARCHAR(100) NOT NULL,
    category_id VARCHAR(50) NOT NULL,
    unit_price NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0),
    PRIMARY KEY (org_id, product_id),
    FOREIGN KEY (org_id, category_id) REFERENCES categories(org_id, category_id)
);

CREATE TABLE IF NOT EXISTS orders (
    org_id VARCHAR(50) NOT NULL,
    order_id VARCHAR(50) NOT NULL,
    order_date TIMESTAMP NOT NULL,
    customer_id VARCHAR(50) NOT NULL,
    PRIMARY KEY (org_id, order_id),
    FOREIGN KEY (org_id, customer_id) REFERENCES customers(org_id, customer_id)
);

CREATE TABLE IF NOT EXISTS order_items (
    org_id VARCHAR(50) NOT NULL,
    order_id VARCHAR(50) NOT NULL,
    item_id VARCHAR(50) NOT NULL,
    product_id VARCHAR(50) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0), -- Copy on purpose!
    PRIMARY KEY (org_id, order_id, item_id),
    FOREIGN KEY (org_id, order_id) REFERENCES orders(org_id, order_id),
    FOREIGN KEY (org_id, product_id) REFERENCES products(org_id, product_id)
);

-- Seed normalized data from flat_sales into normalized tables for org_demo
INSERT INTO customers (org_id, customer_id, customer_name, customer_email, customer_city)
SELECT DISTINCT org_id, md5(customer_email), customer_name, customer_email, customer_city
FROM staging.flat_sales
ON CONFLICT DO NOTHING;

INSERT INTO categories (org_id, category_id, category_name)
SELECT DISTINCT org_id, md5(category_name), category_name
FROM staging.flat_sales
ON CONFLICT DO NOTHING;

INSERT INTO products (org_id, product_id, product_name, category_id, unit_price)
SELECT DISTINCT org_id, md5(product_name), product_name, md5(category_name), unit_price
FROM staging.flat_sales
ON CONFLICT DO NOTHING;

INSERT INTO orders (org_id, order_id, order_date, customer_id)
SELECT DISTINCT org_id, order_id, order_date, md5(customer_email)
FROM staging.flat_sales
ON CONFLICT DO NOTHING;

INSERT INTO order_items (org_id, order_id, item_id, product_id, quantity, unit_price)
SELECT org_id, order_id, order_id || '-' || md5(product_name), md5(product_name), quantity, unit_price
FROM staging.flat_sales
ON CONFLICT DO NOTHING;
