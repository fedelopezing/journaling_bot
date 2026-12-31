export interface HabitModel {
  id: number;
  slug: string;
  label: string;
  weeklyTarget: number;
  active: boolean;
}

export interface ToggleHabitResult {
  habit: HabitModel;
  completed: boolean;
}
