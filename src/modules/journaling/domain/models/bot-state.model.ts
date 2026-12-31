export const STATE_KEYS = {
  PINNED_GOALS_MSG_ID: 'pinned_goals_msg_id',
  PINNED_WEEK_MSG_ID: 'pinned_week_msg_id',
  CURRENT_WEEK: 'current_week',
  GOALS_TEXT: 'goals_text',
} as const;

export type StateKey = (typeof STATE_KEYS)[keyof typeof STATE_KEYS];

export interface BotStateModel {
  key: string;
  value: string;
  updatedAt: Date;
}
