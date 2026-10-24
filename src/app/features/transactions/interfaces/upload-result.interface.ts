import { DuplicateMatch } from './duplicate-match.interface';

export interface UploadResult {
  saved: number;
  duplicates: DuplicateMatch[];
}
