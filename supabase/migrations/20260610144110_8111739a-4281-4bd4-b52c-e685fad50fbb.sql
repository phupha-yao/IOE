
-- Reset existing seeded data (POC; ratings reference space_id with no FK)
TRUNCATE public.space_facts CASCADE;
DELETE FROM public.ratings;
DELETE FROM public.spaces;

-- Helper: insert spaces
WITH new_spaces(slug, name, zone, accent_hue, display_order) AS (
  VALUES
    -- Level 4
    ('pod-a',                        'Pod A',                          'Level 4',                    40,  10),
    ('pod-b',                        'Pod B',                          'Level 4',                    45,  20),
    ('pod-c',                        'Pod C',                          'Level 4',                    50,  30),
    ('pod-d',                        'Pod D',                          'Level 4',                    55,  40),
    ('group-study-round-tables',     'Group study (round tables)',     'Level 4',                    60,  50),
    ('group-study-window',           'Group study (next to window)',   'Level 4',                    65,  60),
    ('group-study-room-1',           'Group study room 1',             'Level 4',                    70,  70),
    ('group-study-room-2',           'Group study room 2',             'Level 4',                    75,  80),
    ('group-booth-1',                'Group booth 1 (sofa)',           'Level 4',                    80,  90),
    ('group-booth-2',                'Group booth 2 (sofa)',           'Level 4',                    85, 100),
    ('group-booth-3',                'Group booth 3 (sofa)',           'Level 4',                    90, 110),
    ('height-adjustable-pc-desk-221','Height adjustable PC desk 221',  'Level 4',                    95, 120),
    ('height-adjustable-pc-desk-222','Height adjustable PC desk 222',  'Level 4',                   100, 130),
    ('height-adjustable-pc-desk-223','Height adjustable PC desk 223',  'Level 4',                   105, 140),
    ('single-adjustable-pc-desk-4',  'Single adjustable PC study desk 4','Level 4',                  110, 150),
    ('single-adjustable-pc-desk-5',  'Single adjustable PC study desk 5','Level 4',                  115, 160),
    ('single-adjustable-desk-1',     'Single adjustable study desk 1', 'Level 4',                   120, 170),
    ('single-adjustable-desk-2',     'Single adjustable study desk 2', 'Level 4',                   125, 180),
    ('single-adjustable-desk-3',     'Single adjustable study desk 3', 'Level 4',                   130, 190),
    ('single-adjustable-desk-4',     'Single adjustable study desk 4', 'Level 4',                   135, 200),
    ('single-study-desks-l4',        'Single study desks',             'Level 4',                    35, 210),

    -- Level 3 (not accessible)
    ('group-pod-e',                  'Group Pod E',                    'Level 3 · not accessible',  200, 310),
    ('group-pod-f',                  'Group Pod F',                    'Level 3 · not accessible',  210, 320),
    ('group-pod-g',                  'Group Pod G',                    'Level 3 · not accessible',  220, 330),
    ('single-study-desks-l3',        'Single study desks',             'Level 3 · not accessible',  230, 340),
    ('single-study-desks-pc-l3',     'Single study desks (PC)',        'Level 3 · not accessible',  240, 350),
    ('accessible-toilets-l3',        'Accessible toilets',             'Level 3 · not accessible',  250, 360),
    ('toilets-l3',                   'Toilets',                        'Level 3 · not accessible',  260, 370),

    -- Level 5 (lift access)
    ('single-study-desks-l5',        'Single study desks',             'Level 5 · lift access',     140, 510),
    ('single-booth-1',               'Single booth 1',                 'Level 5 · lift access',     150, 520),
    ('single-booth-2',               'Single booth 2',                 'Level 5 · lift access',     160, 530),
    ('single-adjustable-pc-desks-l5','Single adjustable PC study desks','Level 5 · lift access',    170, 540)
)
INSERT INTO public.spaces (slug, name, zone, accent_hue, display_order)
SELECT slug, name, zone, accent_hue, display_order FROM new_spaces;

-- Pod A: wheelchair accessible fact
INSERT INTO public.space_facts (space_id, key, label, icon, display_order)
SELECT id, 'wheelchair', 'Wheelchair accessible', '♿', 0
FROM public.spaces WHERE slug = 'pod-a';

-- Level 5 spaces: lift access fact
INSERT INTO public.space_facts (space_id, key, label, icon, display_order)
SELECT id, 'lift', 'Lift access only', '🛗', 0
FROM public.spaces WHERE zone = 'Level 5 · lift access';

-- Level 3 spaces: not step-free fact
INSERT INTO public.space_facts (space_id, key, label, icon, display_order)
SELECT id, 'not-accessible', 'Not step-free', '⚠️', 0
FROM public.spaces WHERE zone = 'Level 3 · not accessible';
