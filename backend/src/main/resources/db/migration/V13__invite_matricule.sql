ALTER TABLE classrooms
  ADD COLUMN invite_code text;

UPDATE classrooms
SET invite_code = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
WHERE invite_code IS NULL;

ALTER TABLE classrooms
  ALTER COLUMN invite_code SET NOT NULL;

CREATE UNIQUE INDEX uq_classrooms_invite_code ON classrooms (invite_code);

ALTER TABLE students
  ADD COLUMN matricule text,
  ADD COLUMN phone_verified boolean NOT NULL DEFAULT false;

UPDATE students
SET matricule = 'M' || id
WHERE matricule IS NULL;

ALTER TABLE students
  ALTER COLUMN matricule SET NOT NULL;

CREATE UNIQUE INDEX uq_students_class_matricule ON students (class_id, lower(matricule));
CREATE UNIQUE INDEX uq_students_phone ON students (phone) WHERE phone IS NOT NULL AND phone <> '';
