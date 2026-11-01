create table if not exists checkout_sagas (
    saga_id varchar(36) primary key,
    checkout_id varchar(100) not null unique,
    user_id varchar(64) not null,
    state varchar(50) not null,
    stock_reserved boolean not null default false,
    voucher_reserved boolean not null default false,
    payment_created boolean not null default false,
    voucher_code varchar(100),
    payment_method varchar(24) not null,
    return_url text,
    cancel_url text,
    ip_address varchar(64),
    failure_code varchar(100),
    last_error varchar(2000),
    created_at timestamptz not null,
    updated_at timestamptz not null,
    version bigint not null default 0
);

create table if not exists checkout_saga_orders (
    id varchar(36) primary key,
    saga_id varchar(36) not null references checkout_sagas(saga_id),
    order_id varchar(64) not null,
    stock_reserved boolean not null default false,
    voucher_reserved boolean not null default false,
    payment_created boolean not null default false,
    payment_completed boolean not null default false,
    constraint uk_checkout_saga_order unique (saga_id, order_id),
    constraint uk_checkout_saga_order_id unique (order_id)
);

create index if not exists idx_checkout_sagas_state_updated on checkout_sagas(state, updated_at);
create index if not exists idx_checkout_saga_orders_saga on checkout_saga_orders(saga_id);

create table if not exists checkout_compensation_tasks (
    id varchar(36) primary key,
    saga_id varchar(36),
    order_id varchar(64) not null,
    type varchar(32) not null,
    status varchar(16) not null,
    attempts integer not null,
    next_attempt_at timestamptz not null,
    locked_at timestamptz,
    completed_at timestamptz,
    last_error varchar(2000),
    created_at timestamptz not null,
    updated_at timestamptz not null,
    version bigint not null default 0
);

alter table checkout_compensation_tasks
    add column if not exists saga_id varchar(36);
create unique index if not exists uk_checkout_compensation_saga_order_type
    on checkout_compensation_tasks(saga_id, order_id, type)
    where saga_id is not null;
