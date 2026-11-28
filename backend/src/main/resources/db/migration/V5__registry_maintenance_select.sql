-- The maintenance role must read a row in order to alter it while simulating tampering.
GRANT SELECT ON registry_entries TO reunion_registry_maintenance;
