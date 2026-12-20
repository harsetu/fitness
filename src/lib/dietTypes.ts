export type MealType = 'breakfast' | 'lunch' | 'snacks' | 'dinner';

export interface Food {
  id: number;
  name: string;
  serving_unit: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface DietLog {
  id: string;
  user_id: string;
  log_date: string;
  meal_type: MealType;
  food_id: number | null;
  custom_food_name: string | null;
  quantity: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  photo_url: string | null;
  created_at: string;
}

export interface WaterLog {
  id: string;
  user_id: string;
  log_date: string;
  glasses: number;
}

export interface DailyTargets {
  daily_calorie_target: number;
  protein_target_g: number;
  carbs_target_g: number;
  fat_target_g: number;
}

export interface MacroTotals {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface ProgressEntry {
  id: string;
  user_id: string;
  entry_date: string;
  weight_kg: number | null;
  chest_cm: number | null;
  waist_cm: number | null;
  hips_cm: number | null;
  arms_cm: number | null;
  thighs_cm: number | null;
  body_fat_percent: number | null;
  notes: string | null;
  photo_front_url: string | null;
  photo_side_url: string | null;
  photo_back_url: string | null;
  created_at: string;
}

export interface Feedback {
  id: string;
  user_id: string;
  log_date: string;
  message: string;
  created_at: string;
}

export const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'snacks', 'dinner'];

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  snacks: 'Snacks',
  dinner: 'Dinner',
};
