-- 0016 revoked execute on every function in schema public. Where extensions such as citext are
-- installed in public (local and fresh databases), that also blocked their operator functions
-- (e.g. ILIKE on an email column), so scanner searches failed with "permission denied".
-- Extension functions are not application code: give their execute right back.
do $$
declare r record;
begin
  for r in select p.oid::regprocedure as f
             from pg_proc p
             join pg_depend d on d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e'
             join pg_extension x on x.oid = d.refobjid
            where p.pronamespace = 'public'::regnamespace loop
    execute format('grant execute on function %s to public', r.f);
  end loop;
end $$;
