// Domain Service Interface: ICodeAnalyzer

import { ReviewResult } from '../value-objects/ReviewResult.js';
import { ReviewType } from '../types.js';

export interface ICodeAnalyzer {
  /**
   * Check if this analyzer supports the given review type
   */
  supports(reviewType: ReviewType): boolean;

  /**
   * Analyze code and return review results
   */
  analyze(code: string, filePath: string): ReviewResult[];
}