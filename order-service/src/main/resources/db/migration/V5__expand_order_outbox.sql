alter table outbox_events add column if not exists event_id varchar(36);
alter table outbox_events add column if not exists topic varchar(150);
alter table outbox_events add column if not exists event_version integer not null default 1;
alter table outbox_events add column if not exists correlation_id varchar(100);

update outbox_events
set event_id = id
where event_id is null;

update outbox_events
set topic = case
                when upper(type) = 'ORDER_CREATED' then 'order-stock-topic'
                else 'order-issue-topic'
    end
where topic is null;

alter table outbox_events alter column event_id set not null;
alter table outbox_events alter column topic set not null;

create unique index if not exists uk_order_outbox_event_id
    on outbox_events(event_id);
create index if not exists idx_order_outbox_topic_due
    on outbox_events(topic, sent, dead, next_attempt_at);