-- When a container first got the officer's decision. It stays when the decision is taken back, so only an owner can delete the container.
alter table box add column finished_at text;
update box set finished_at = coalesce(decision_on, updated_at) where decision <> 'none';
create trigger box_finished after update of decision on box when new.decision <> 'none' and new.finished_at is null
begin update box set finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = new.id; end;
create trigger box_added_finished after insert on box when new.decision <> 'none' and new.finished_at is null
begin update box set finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = new.id; end;
