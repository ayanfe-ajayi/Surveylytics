export type Cell = string | number | boolean | null;
export type Kind = 'numeric' | 'categorical' | 'boolean' | 'date' | 'identifier' | 'likert';
export interface Column { id: string; name: string; kind: Kind }
export interface Dataset { columns: Column[]; rows: Cell[][]; warnings: string[] }
export interface Analysis { id: string; user_id?: string; name: string; description: string; original_filename: string; file_type: string; respondent_count: number; column_count: number; dataset: Dataset; analysis_config: { excluded: string[] }; created_at: string; updated_at: string }
