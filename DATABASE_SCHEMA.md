# Database schema

Phase 1 stores each table as a JSON file shaped exactly like the types in `src/lib/types.ts`. This is the PostgreSQL design for the Supabase move. It has **not** been run against a database yet.

```sql
create type status as enum ('active', 'draft');
create type order_status as enum ('placed', 'packed', 'dispatched', 'delivered', 'cancelled');
create type return_status as enum ('requested', 'approved', 'refunded', 'declined');

create table profiles (id uuid primary key references auth.users on delete cascade, name text not null, phone text not null default '', role text not null default 'customer' check (role in ('customer','admin')), disabled boolean not null default false, created_at timestamptz not null default now());

create table categories (id text primary key, name text not null, department text not null check (department in ('clothing','footwear','accessories')));
create table products (id text primary key, name text not null, category_id text not null references categories, department text not null, gender text[] not null, price int not null check (price > 0), description text not null, details text[] not null default '{}', material text not null default '', care text[] not null default '{}', size_system text not null, sizes text[] not null, is_new boolean not null default false, status status not null default 'draft', created_at timestamptz not null default now());
create table product_colours (product_id text references products on delete cascade, id text, name text not null, hex text not null, image text not null, is_preview boolean not null default false, position int not null, primary key (product_id, id));
create table product_media (id uuid primary key default gen_random_uuid(), product_id text not null references products on delete cascade, kind text not null check (kind in ('cutout','worn','detail','video')), src text not null, alt text not null, caption text not null default '', position int not null);
create table product_pairs (product_id text references products on delete cascade, pair_id text references products on delete cascade, position int not null, primary key (product_id, pair_id));
create table inventory (product_id text, colour_id text, size text, quantity int not null default 0 check (quantity >= 0), primary key (product_id, colour_id, size), foreign key (product_id, colour_id) references product_colours on delete cascade);

create table models (id text primary key, name text not null, gender text not null, image text not null, near text not null, far text not null, alt text not null, cutout boolean not null);
create table looks (id text primary key, name text not null, model_id text not null references models, position int not null, status status not null default 'draft');
create table hotspots (id text, look_id text references looks on delete cascade, product_id text not null references products, x numeric(4,1) not null check (x between 0 and 100), y numeric(4,1) not null check (y between 0 and 100), match text not null check (match in ('exact','closest')), position int not null, primary key (look_id, id));
create table collections (id text primary key, name text not null, description text not null default '', status status not null default 'draft');
create table collection_looks (collection_id text references collections on delete cascade, look_id text references looks on delete cascade, primary key (collection_id, look_id));
create table collection_products (collection_id text references collections on delete cascade, product_id text references products on delete cascade, primary key (collection_id, product_id));

create table discounts (code text primary key, kind text not null check (kind in ('percent','fixed')), value int not null check (value > 0), min_subtotal int not null default 0, max_uses int check (max_uses > 0), expires timestamptz, status status not null default 'draft');
create table shipping_zones (id text primary key, name text not null, description text not null default '', fee int not null, free_over int, eta text not null default '', international boolean not null default false, regions text[] not null default '{}', position int not null default 0, status status not null default 'draft');
create table payment_methods (id text primary key, name text not null, description text not null default '', provider text not null, status status not null default 'draft');
create table banners (id text primary key, text text not null, href text not null default '', status status not null default 'draft');
create table content (id text primary key, title text not null, body text not null, draft boolean not null default false, hidden boolean not null default false, image text, product_id text references products on delete set null);
create table media (id uuid primary key, src text not null, kind text not null, name text not null, created_at timestamptz not null default now());

create table orders (id text primary key, user_id uuid references auth.users, email text not null, address jsonb not null, currency char(3) not null default 'GHS', subtotal int not null, discount int not null, shipping int not null, total int not null, discount_code text, zone text not null, eta text not null, payment_method text not null, payment_status text not null check (payment_status in ('sandbox','due','paid','refunded')), tracking text not null default '', notes text not null default '', status order_status not null default 'placed', created_at timestamptz not null default now());
create table order_lines (order_id text references orders on delete cascade, product_id text not null, colour_id text not null, size text not null, qty int not null check (qty between 1 and 10), name text not null, colour text not null, price int not null, image text not null, primary key (order_id, product_id, colour_id, size));
create table order_events (order_id text references orders on delete cascade, status order_status not null, at timestamptz not null default now(), primary key (order_id, status));
create table returns (id uuid primary key default gen_random_uuid(), order_id text not null references orders, email text not null, reason text not null, status return_status not null default 'requested', restocked boolean not null default false, created_at timestamptz not null default now());
create table messages (id uuid primary key default gen_random_uuid(), name text not null, email text not null, topic text not null, body text not null, handled boolean not null default false, created_at timestamptz not null default now());
create table activity (id uuid primary key default gen_random_uuid(), at timestamptz not null default now(), actor uuid references auth.users, section text not null, action text not null, item text not null);
```

## Notes for the migration
- **Money** is whole pesewas.
- **Hotspots** are percentages of the shared 620 × 1330 model canvas, so they hold at every screen size.
- **Order lines** copy name, price and image, so later edits never change an old order.
- **Stock** must fall inside one transaction with `update ... set quantity = quantity - $1 where quantity >= $1`, replacing the in-process lock used now.
- **Delivery zones:** an active region may belong to one active zone only. The admin checks this today; enforce it with a trigger.
- **Staff notes** on orders must never be selectable by customers. Use a view or a separate table.
- **Row level security:** the public may read active catalogue rows; customers may read their own orders; admins may write; orders, returns and messages are inserted by the server role only.
