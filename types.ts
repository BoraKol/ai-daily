
export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  impact: string;
  category: string;
  date: string;
  folderId?: string; // Optional: ID of the folder this item belongs to
  readCount?: number; // Optional: Number of views/reads
  url?: string; // Optional: Original source URL
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface NewsletterReport {
  date: string;
  headline: string;
  summary: string;
  items: NewsItem[];
  sources: GroundingSource[];
}

export interface Folder {
  id: string;
  name: string;
  icon: string;
  isSystem: boolean; // Cannot be deleted if true
  isPinned?: boolean; // If true, stays at the top of the list
}

export interface AppState {
  currentReport: NewsletterReport | null;
  loading: boolean;
  error: string | null;
  history: NewsletterReport[];
  savedNews: NewsItem[];
  folders: Folder[];
  activeFolderId: string;
  currentView: 'home' | 'saved';
}
