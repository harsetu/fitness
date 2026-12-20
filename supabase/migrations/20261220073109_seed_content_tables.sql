/*
# Seed testimonials and transformations from current placeholders

1. Data
- 4 testimonials + 1 video testimonial, and 3 transformation pairs, matching the current
  siteContent.ts placeholder content so the public site renders identically.
2. Notes
- Idempotent: only inserts if the table is empty (ON CONFLICT not available without a unique
  key on text, so guarded by a count check via WHERE NOT EXISTS on a name probe).
*/

INSERT INTO testimonials (name, result, text, rating, video_url, sort_order)
SELECT * FROM (VALUES
  ('Priya S.', 'Lost 8 kg',
   'I''d tried every app and diet. The accountability made the difference — I actually stuck with it this time and the results speak for themselves.',
   5::int, NULL::text, 1::int),
  ('Rahul M.', 'Added 12 kg to bench press',
   'The home training sessions fit perfectly around my work schedule. Every session is planned, every week I''m stronger. Worth every rupee.',
   5, NULL, 2),
  ('Anita K.', 'Ran her first 10K',
   'Online coaching sounded too good to be true, but the form-check videos and daily check-ins kept me on track better than any gym membership ever did.',
   5, NULL, 3),
  ('Vikram T.', 'Lost 6 kg',
   'Great structured program. The nutrition guidance was simple and realistic — no crazy diets, just habits I can keep. Months in and still going.',
   4, NULL, 4),
  ('Arjun', '6-month transformation',
   'The best decision I made for my health. The structure and support are on another level.',
   5, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 5)
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM testimonials WHERE name = 'Priya S.');

INSERT INTO transformations (before_url, after_url, caption, sort_order)
SELECT * FROM (VALUES
  ('https://images.pexels.com/photos/4162553/pexels-photo-4162553.jpeg?auto=compress&cs=tinysrgb&h=800&w=600',
   'https://images.pexels.com/photos/17210041/pexels-photo-17210041.jpeg?auto=compress&cs=tinysrgb&h=800&w=600',
   '12-week cut', 1),
  ('https://images.pexels.com/photos/1552104/pexels-photo-1552104.jpeg?auto=compress&cs=tinysrgb&h=800&w=600',
   'https://images.pexels.com/photos/1552106/pexels-photo-1552106.jpeg?auto=compress&cs=tinysrgb&h=800&w=600',
   'Strength build', 2),
  ('https://images.pexels.com/photos/34791493/pexels-photo-34791493.jpeg?auto=compress&cs=tinysrgb&h=800&w=600',
   'https://images.pexels.com/photos/34791487/pexels-photo-34791487.jpeg?auto=compress&cs=tinysrgb&h=800&w=600',
   'Consistency win', 3)
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM transformations WHERE caption = '12-week cut');
