-- One row per thing the user saved: an exercise, a day of the plan, a set, a meal, a daily value.
CREATE TABLE records (
  kind TEXT NOT NULL,
  id TEXT NOT NULL,
  data TEXT NOT NULL CHECK (json_valid(data)),
  updated INTEGER NOT NULL,            -- when it was changed on the phone, ms
  deleted INTEGER NOT NULL DEFAULT 0,
  rev INTEGER NOT NULL,                -- grows with every write; phones ask for rows above the last one they saw
  PRIMARY KEY (kind, id)
) WITHOUT ROWID;
CREATE INDEX records_rev ON records (rev);

-- Wrong passwords per address, to slow down guessing.
CREATE TABLE tries (ip TEXT PRIMARY KEY, n INTEGER NOT NULL, since INTEGER NOT NULL);

-- Handy for looking at the workouts in the D1 console.
CREATE VIEW sets_view AS
SELECT json_extract(s.data, '$.d') AS day, json_extract(e.data, '$.name') AS exercise,
       json_extract(s.data, '$.kg') AS kg, json_extract(s.data, '$.reps') AS reps
FROM records s LEFT JOIN records e ON e.kind = 'ex' AND e.id = json_extract(s.data, '$.ex')
WHERE s.kind = 'set' AND s.deleted = 0;
