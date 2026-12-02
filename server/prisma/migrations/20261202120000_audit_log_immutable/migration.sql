-- Enforce audit_log immutability at the database level, not just by convention: no code path
-- calls .update()/.delete() on it today, but nothing stopped a future change, a raw SQL session,
-- or a manual edit from rewriting history. This makes that fail regardless of role or code path.
--
-- One legitimate update is allowed: the request_id -> NULL set by AuditLog.request's
-- onDelete: SetNull foreign key, if a request row is ever deleted. Everything else about a row
-- (actor, action, metadata, org_id, created_at) is frozen the moment it's created, and deletes
-- are never allowed.
CREATE OR REPLACE FUNCTION audit_log_block_update() RETURNS trigger AS $$
BEGIN
  IF NEW.actor IS DISTINCT FROM OLD.actor
     OR NEW.action IS DISTINCT FROM OLD.action
     OR NEW.metadata IS DISTINCT FROM OLD.metadata
     OR NEW.org_id IS DISTINCT FROM OLD.org_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'audit_log rows are append-only: only request_id may be cleared by its foreign key';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION audit_log_block_delete() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_log rows are append-only: delete is not permitted';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_log_no_update
  BEFORE UPDATE ON "audit_log"
  FOR EACH ROW EXECUTE FUNCTION audit_log_block_update();

CREATE TRIGGER audit_log_no_delete
  BEFORE DELETE ON "audit_log"
  FOR EACH ROW EXECUTE FUNCTION audit_log_block_delete();
