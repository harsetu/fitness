/*
# Seed 40 common Indian foods with per-serving nutrition values

1. Data
- 40 rows in `foods` covering staples, proteins, dairy, snacks, and drinks with realistic
  per-serving calories and macros (roti, rice, dal, paneer, egg, chicken, curd, poha, upma,
  idli, dosa, banana, milk, oats, etc.).
2. Notes
- Idempotent: ON CONFLICT (name) DO UPDATE keeps names stable on rebuilds.
*/

INSERT INTO foods (name, serving_unit, calories, protein_g, carbs_g, fat_g) VALUES
  ('Roti (whole wheat)', '1 roti', 104, 3.4, 18.0, 1.8),
  ('Cooked White Rice', '1 bowl (150 g)', 195, 4.0, 44.0, 0.4),
  ('Brown Rice (cooked)', '1 bowl (150 g)', 165, 3.8, 34.0, 1.3),
  ('Toor Dal (cooked)', '1 bowl (150 g)', 174, 9.0, 27.0, 2.5),
  ('Moong Dal (cooked)', '1 bowl (150 g)', 152, 10.0, 22.0, 1.8),
  ('Chana Dal (cooked)', '1 bowl (150 g)', 180, 9.5, 28.0, 2.8),
  ('Rajma (cooked)', '1 bowl (150 g)', 190, 10.0, 30.0, 2.5),
  ('Chole (cooked)', '1 bowl (150 g)', 210, 9.0, 32.0, 4.5),
  ('Paneer', '100 g', 265, 18.0, 3.5, 20.0),
  ('Tofu', '100 g', 145, 15.0, 3.0, 8.0),
  ('Egg (whole, boiled)', '1 egg', 78, 6.3, 0.6, 5.3),
  ('Egg White (boiled)', '1 white', 17, 3.6, 0.2, 0.1),
  ('Chicken Breast (cooked)', '100 g', 165, 31.0, 0.0, 3.6),
  ('Chicken Curry', '1 bowl (150 g)', 245, 20.0, 6.0, 15.0),
  ('Mutton Curry', '1 bowl (150 g)', 320, 22.0, 5.0, 23.0),
  ('Fish Curry', '1 bowl (150 g)', 210, 19.0, 5.0, 12.0),
  ('Fish (fried)', '2 pieces', 280, 22.0, 10.0, 17.0),
  ('Prawns (cooked)', '100 g', 99, 24.0, 0.2, 0.3),
  ('Curd (plain)', '1 cup (200 g)', 120, 8.0, 9.0, 5.0),
  ('Greek Yogurt', '1 cup (170 g)', 100, 17.0, 6.0, 0.7),
  ('Poha', '1 plate (150 g)', 205, 4.0, 42.0, 2.5),
  ('Upma', '1 plate (150 g)', 235, 5.5, 38.0, 7.0),
  ('Idli', '1 idli', 58, 2.0, 12.0, 0.3),
  ('Plain Dosa', '1 dosa', 133, 3.0, 22.0, 3.7),
  ('Masala Dosa', '1 dosa', 250, 4.5, 38.0, 8.5),
  ('Medu Vada', '1 vada', 130, 3.5, 14.0, 7.0),
  ('Sambar', '1 bowl (150 g)', 120, 5.0, 18.0, 3.0),
  ('Banana', '1 medium', 105, 1.3, 27.0, 0.4),
  ('Apple', '1 medium', 95, 0.5, 25.0, 0.3),
  ('Mango', '1 cup pieces', 100, 1.4, 25.0, 0.6),
  ('Whole Milk', '1 glass (250 ml)', 150, 8.0, 12.0, 8.0),
  ('Toned Milk', '1 glass (250 ml)', 120, 8.0, 12.0, 5.0),
  ('Oats (dry, rolled)', '40 g', 152, 5.3, 27.0, 2.6),
  ('Dalia (cooked)', '1 bowl (150 g)', 130, 4.5, 25.0, 1.0),
  ('Bread (white)', '2 slices', 140, 4.0, 26.0, 1.8),
  ('Peanut Butter', '1 tbsp', 94, 4.0, 3.0, 8.0),
  ('Almonds', '10 pieces', 70, 2.5, 2.5, 6.0),
  ('Walnuts', '5 halves', 65, 1.5, 1.4, 6.5),
  ('Chai (with sugar)', '1 cup', 60, 2.0, 8.0, 2.0),
  ('Filter Coffee (with milk)', '1 cup', 45, 2.0, 5.0, 1.5)
ON CONFLICT (name) DO UPDATE SET
  serving_unit = EXCLUDED.serving_unit,
  calories = EXCLUDED.calories,
  protein_g = EXCLUDED.protein_g,
  carbs_g = EXCLUDED.carbs_g,
  fat_g = EXCLUDED.fat_g;
