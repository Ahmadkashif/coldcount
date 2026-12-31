create table box (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  number text not null,
  fruit text not null,
  origin text not null,
  vessel text not null default '',
  port text not null default '',
  -- On the same clock as the probe file, without a zone.
  arrive text,
  schedule text not null,
  -- What each probe read in ice water, in °C. Null when not checked.
  ice text not null default '[]',
  note text not null default '',
  decision text not null default 'none' check (decision in ('none', 'accepted', 'rejected')),
  decision_by text not null default '',
  decision_on text,
  decision_note text not null default ''
);
create table log (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  box_id text not null references box(id) on delete cascade,
  file_id text,
  name text not null,
  unit text not null,
  -- 1 when the maker's program already took the ice bath readings off.
  corrected integer not null default 0,
  names text not null,
  -- [[minutes, p1, p2, p3], ...] in °C, as read, before any correction.
  readings text not null,
  skipped text not null default '[]',
  by_name text not null
);
create index log_box on log (workspace_id, box_id);
create table paper (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  box_id text not null references box(id) on delete cascade,
  file_id text not null,
  number text not null,
  headline text not null,
  by_name text not null
);
create index paper_box on paper (workspace_id, box_id);
