
DO $$
DECLARE
  v_space uuid;
  i int;
  v_noise int; v_light int; v_crowd int; v_temp int;
  v_note text;
  v_notes text[] := ARRAY[
    'Great for a quick group sync, gets warm after 3pm.',
    'Pretty buzzy but I could still hear my own thoughts.',
    'Lights are a bit cold but not harsh.',
    'Whiteboard markers were all dry, bring your own.',
    'Found it half empty on a Tuesday morning, perfect.',
    'Chairs are not the comfiest for long sessions.',
    'Air feels stuffy when all six seats are taken.'
  ];
BEGIN
  SELECT id INTO v_space FROM public.spaces WHERE slug = 'group-pod-e';
  IF v_space IS NULL THEN RAISE NOTICE 'group-pod-e not found, skipping seed'; RETURN; END IF;

  -- Avoid duplicate seeding
  IF (SELECT count(*) FROM public.ratings WHERE space_id = v_space AND device_id LIKE 'demo-seed-%') >= 40 THEN
    RAISE NOTICE 'Demo seed already present, skipping.';
    RETURN;
  END IF;

  FOR i IN 1..52 LOOP
    -- crowd: skewed busy (3-5)
    v_crowd := LEAST(5, GREATEST(1, 3 + (floor(random()*3))::int - (CASE WHEN random() < 0.15 THEN 2 ELSE 0 END)));
    -- noise: tracks crowd loosely
    v_noise := LEAST(5, GREATEST(1, v_crowd + (CASE WHEN random() < 0.5 THEN 0 ELSE (CASE WHEN random() < 0.5 THEN -1 ELSE 1 END) END)));
    -- light: mostly comfortable (3), some 2 or 4
    v_light := LEAST(5, GREATEST(1, 3 + (CASE WHEN random() < 0.6 THEN 0 WHEN random() < 0.5 THEN -1 ELSE 1 END)));
    -- temp: warm-ish, spread 2-5
    v_temp  := LEAST(5, GREATEST(1, 3 + (CASE WHEN random() < 0.45 THEN 1 WHEN random() < 0.3 THEN 0 WHEN random() < 0.5 THEN -1 ELSE 2 END)));

    IF random() < 0.18 THEN
      v_note := v_notes[1 + floor(random()*array_length(v_notes,1))::int];
    ELSE
      v_note := NULL;
    END IF;

    INSERT INTO public.ratings (
      space_id, device_id, noise, light, crowd, temp, flags, note, partial, elapsed_ms, layout, created_at
    ) VALUES (
      v_space,
      'demo-seed-' || i::text,
      v_noise, v_light, v_crowd, v_temp,
      '{}'::text[],
      v_note,
      false,
      8000 + floor(random()*12000)::int,
      (ARRAY['chips','slider','wheel','swipe','pad'])[1 + floor(random()*5)::int],
      now() - (floor(random()*25)::int || ' days')::interval - (floor(random()*86400)::int || ' seconds')::interval
    );
  END LOOP;
END $$;
