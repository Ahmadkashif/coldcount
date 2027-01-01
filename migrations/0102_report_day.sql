-- The day printed in the report. Older reports carry the day it was in UTC.
alter table paper add column made_on text not null default '';
update paper set made_on = substr(created_at, 1, 10);
-- The time zone a probe file gives for its own times. Empty when it gives none, null when nobody has looked yet.
alter table log add column clock text;
