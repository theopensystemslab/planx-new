UPDATE flows
SET category = 'guidance'
WHERE is_service = true
    AND archived_at IS NULL
    AND category IS NULL
    AND (slug LIKE '%find-out-if%'
        OR slug LIKE '%check-if%');
