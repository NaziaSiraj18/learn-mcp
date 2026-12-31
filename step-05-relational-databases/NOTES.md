Live `/mcp` URL: `https://learn-mcp-step-05.nazia-siraj.workers.dev/mcp`

# Step 05 — Relational Databases and Normal Forms

## Supporting documentation

- [Operations runbook](operations-runbook.md)

## 1NF (First Normal Form)

**Rule:** Each cell holds one atomic (indivisible) value, and there are no repeating groups.

**What broke 1NF in `staging.flat_sales`:**
- `staging.flat_sales` has no primary key and repeats customer/product facts on every row.
- Row `ORD-004` packs multiple products and categories into single cells (`"Basmati Rice 10kg, Sunflower Oil 5L"` and `"Grains, Oils"`).

**How we fixed it:**
- Each order line is stored as its own row in `order_items` with a composite primary key `(org_id, order_id, item_id)` so every cell holds a single value.

## 2NF (Second Normal Form)

**Rule:** The table is in 1NF, AND every non-key column depends on the **whole** primary key (no partial dependencies).

**What broke 2NF:**
- On an order-line table keyed by `(org_id, order_id, product_id)`:
  - `customer_name`, `customer_email`, and `customer_city` depend on the order/customer, not on the product.
  - `product_name` and `category_name` depend on `product_id`, not on `order_id`.

**How we fixed it:**
- Split customer facts into `customers`, order headers into `orders`, product facts into `products`, and order lines into `order_items`.

## 3NF (Third Normal Form)

**Rule:** The table is in 2NF, AND no non-key column depends on another non-key column (no transitive dependencies).

**What broke 3NF:**
- In `staging.flat_sales`, `category_name` depended on `product_name` rather than the order line, which caused inconsistent category spellings (e.g. `"Spices"` vs `"Spice & Herbs"` in `ORD-006`).
- Customer city was repeated across orders, causing an update anomaly (`ORD-001`/`ORD-003` show Ali Khan in `"Karachi"`, while `ORD-005` shows `"Hyderabad"`).

**Our normalized 3NF tables (all scoped by `org_id`):**
- **`customers`**: PK `(org_id, customer_id)`, UNIQUE `(org_id, customer_email)` — `customer_name`, `customer_email`, `customer_city`
- **`categories`**: PK `(org_id, category_id)`, UNIQUE `(org_id, category_name)` — `category_name`
- **`products`**: PK `(org_id, product_id)`, UNIQUE `(org_id, product_name)`, FK `(org_id, category_id)` → `categories`, CHECK `(unit_price >= 0)`
- **`orders`**: PK `(org_id, order_id)`, FK `(org_id, customer_id)` → `customers` — `order_date`, `customer_id`
- **`order_items`**: PK `(org_id, order_id, item_id)`, FK `(org_id, order_id)` → `orders`, FK `(org_id, product_id)` → `products`, CHECK `(quantity > 0)`, CHECK `(unit_price >= 0)`

**Copy kept on purpose:**
- `order_items.unit_price` intentionally breaks strict 3NF so historical invoices keep the exact sale price even when `products.unit_price` changes later.

## ER Diagram

```mermaid
erDiagram
    customers {
        varchar org_id PK
        varchar customer_id PK
        varchar customer_name
        varchar customer_email UK
        varchar customer_city
    }
    categories {
        varchar org_id PK
        varchar category_id PK
        varchar category_name UK
    }
    products {
        varchar org_id PK
        varchar product_id PK
        varchar product_name UK
        varchar category_id FK
        numeric unit_price
    }
    orders {
        varchar org_id PK
        varchar order_id PK
        timestamp order_date
        varchar customer_id FK
    }
    order_items {
        varchar org_id PK
        varchar order_id PK, FK
        varchar item_id PK
        varchar product_id FK
        int quantity
        numeric unit_price
    }

    customers ||--o{ orders : places
    categories ||--o{ products : contains
    orders ||--o{ order_items : includes
    products ||--o{ order_items : referenced_by
```

## Notes on Multi-Tenancy & Next Step

- Every business table carries `org_id` in its primary key and foreign keys so no row can reference another company's row.
- Every tool query is fixed, parameterized, and scoped to the verified session's `org_id` (no SQL or `org_id` accepted from the model, and no fallback to `org_demo`).
- PostgreSQL Row-Level Security (RLS) and Hyperdrive are **not** enabled yet in Step 05 — they are added in Step 06.

## Practice Questions (optional, ungraded)

Practice: TODO (write your 15 answers here before opening the answers in README.md)

## Reflection (write in your own words before tagging `step-05-done`)

- What I learned: TODO
- What was hard and how I got past it: TODO
- What I will learn next on your own: TODO
