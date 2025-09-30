// Entity: CodeReview (Aggregate Root)

import { ReviewResult } from '../value-objects/ReviewResult.js';
import { ReviewCriteria } from '../value-objects/ReviewCriteria.js';
import { Severity } from '../types.js';

export class CodeReview {
  private results: ReviewResult[] = [];

  constructor(
    public readonly id: string,
    public readonly code: string,
    public readonly filePath: string,
    public readonly criteria: ReviewCriteria
  ) {
    if (!code.trim()) {
      throw new Error('Code cannot be empty');
    }
    if (!filePath.trim()) {
      throw new Error('File path cannot be empty');
    }
  }

  addResult(result: ReviewResult): void {
    this.results.push(result);
  }

  getResults(): ReadonlyArray<ReviewResult> {
    return [...this.results];
  }

  getResultsBySeverity(severity: Severity): ReadonlyArray<ReviewResult> {
    return this.results.filter((r) => r.severity === severity);
  }

  getTotalIssues(): number {
    return this.results.length;
  }

  calculateScore(): number {
    // Note: score of 10 when no issues found may indicate unsupported language
    if (this.results.length === 0) return 10;

    const weights = {
      [Severity.CRITICAL]: 10,
      [Severity.HIGH]: 5,
      [Severity.MEDIUM]: 2,
      [Severity.LOW]: 1,
    };

    const totalPenalty = this.results.reduce((sum, result) => {
      return sum + weights[result.severity];
    }, 0);

    // Simple scoring: start from 10, subtract penalties
    const score = Math.max(0, 10 - totalPenalty * 0.1);
    return Math.round(score * 10) / 10;
  }

  hasIssues(): boolean {
    return this.results.length > 0;
  }
}