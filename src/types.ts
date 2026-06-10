export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface TaskItem {
  id?: string; // Client-side side-effect identifier
  title: string;
  category: string;
  priority: 'High' | 'Medium' | 'Low' | string;
  estimatedMinutes: number;
  actionPlan: string[];
}

export interface GroundedSearchResult {
  text: string;
  sources: {
    title: string;
    url: string;
  }[];
}
