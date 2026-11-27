export interface CampaignSummary {
  id: string;
  name: string;
  location: string;
  level: number;
  phase: string;
  updatedAt: string;
}

export interface ActionResponse {
  state?: import("@/lib/rules/types").GameState;
  events?: string[];
  error?: string;
  id?: string;
  quest?: import("@/lib/rules/types").Quest;
  dressing?: { name: string; description: string; ambience: string; themeId: string };
}