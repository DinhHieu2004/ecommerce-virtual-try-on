create table if not exists processed_events (
    event_id varchar(36) primary key,
    event_type varchar(100) not null,
    processed_at timestamptz not null
);
