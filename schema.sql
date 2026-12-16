create schema if not exists travel;
revoke all on schema travel from public;
create table if not exists travel.staff (login text primary key, role text not null, hash text not null, enabled boolean default true);
create table if not exists travel.sessions(token text primary key, login text references travel.staff, expires timestamptz);
create table if not exists travel.events(id serial primary key, kind text not null, actor text not null, day date not null, payload jsonb not null, dedup text unique not null, created timestamptz default now());
create table if not exists travel.lines(event_id integer references travel.events, account text not null, cents bigint not null, customer int, invoice int, supplier text);
create index if not exists travel_accounts on travel.lines(account);
create table if not exists travel.settings(name text primary key, value jsonb not null);
create table if not exists travel.files(id serial primary key, media text, bytes bytea, shared boolean default false);
