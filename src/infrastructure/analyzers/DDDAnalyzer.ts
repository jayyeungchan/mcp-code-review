// Infrastructure: DDD Analyzer

import { ICodeAnalyzer } from '../../domain/services/ICodeAnalyzer.js';
import { ReviewResult } from '../../domain/value-objects/ReviewResult.js';
import { CodeLocation } from '../../domain/value-objects/CodeLocation.js';
import { Severity, Category, ReviewType } from '../../domain/types.js';

export class DDDAnalyzer implements ICodeAnalyzer {
  supports(reviewType: ReviewType): boolean {
    return reviewType === ReviewType.DDD || reviewType === ReviewType.ALL;
  }

  analyze(code: string, filePath: string): ReviewResult[] {
    const results: ReviewResult[] = [];
    const lines = code.split('\n');

    // Rule 1: Check for direct collection exposure (returning mutable arrays)
    results.push(...this.checkCollectionExposure(lines, filePath));

    // Rule 2: Check for mutable value objects (setters in value objects)
    results.push(...this.checkMutableValueObjects(lines, filePath));

    // Rule 3: Check for domain services with infrastructure dependencies
    results.push(...this.checkDomainServicePurity(lines, filePath));

    return results;
  }

  private checkCollectionExposure(lines: string[], filePath: string): ReviewResult[] {
    const results: ReviewResult[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineNumber = i + 1;

      // Pattern: methods returning arrays directly (e.g., getItems(): Item[])
      const collectionReturnPattern = /(?:get|retrieve)\w*\s*\([^)]*\)\s*:\s*(?!Readonly)(\w+)\s*\[\s*\]/;

      if (collectionReturnPattern.test(line)) {
        results.push(
          new ReviewResult(
            Severity.CRITICAL,
            Category.DDD_ENCAPSULATION,
            'Entity exposes internal collection directly',
            new CodeLocation(filePath, lineNumber),
            'Return ReadonlyArray<T> or a copy of the array using spread operator: return [...this.items]',
            'Breaks encapsulation, allows external mutation of internal state',
            line.trim()
          )
        );
      }

      // Pattern: public fields with arrays
      const publicArrayPattern = /public\s+\w+\s*:\s*\w+\s*\[\s*\]/;
      if (publicArrayPattern.test(line)) {
        results.push(
          new ReviewResult(
            Severity.CRITICAL,
            Category.DDD_ENCAPSULATION,
            'Public array field exposes internal collection',
            new CodeLocation(filePath, lineNumber),
            'Make field private or readonly, provide controlled access through methods',
            'Direct field access violates encapsulation',
            line.trim()
          )
        );
      }
    }

    return results;
  }

  private checkMutableValueObjects(lines: string[], filePath: string): ReviewResult[] {
    const results: ReviewResult[] = [];
    let inValueObjectClass = false;
    let className = '';

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineNumber = i + 1;

      // Detect value object classes (heuristic: class name contains "Value" or common VO names)
      const classPattern = /class\s+(\w*(?:Value|Criteria|Result|Location|Address|Money|Email)\w*)/;
      const match = line.match(classPattern);
      if (match) {
        inValueObjectClass = true;
        className = match[1];
      }

      // Exit class context
      if (inValueObjectClass && line.trim() === '}' && line.indexOf('class') === -1) {
        inValueObjectClass = false;
      }

      // Check for setters in value objects
      if (inValueObjectClass && /set\s+\w+\s*\(/.test(line)) {
        results.push(
          new ReviewResult(
            Severity.CRITICAL,
            Category.DDD_VALUE_OBJECT,
            `Value object '${className}' has mutable setter method`,
            new CodeLocation(filePath, lineNumber),
            'Make value objects immutable by removing setters and using readonly properties',
            'Value objects should be immutable to ensure consistency and prevent side effects',
            line.trim()
          )
        );
      }

      // Check for non-readonly properties in constructor
      if (inValueObjectClass && /(?:public|private|protected)\s+\w+\s*:/.test(line) && !line.includes('readonly')) {
        results.push(
          new ReviewResult(
            Severity.HIGH,
            Category.DDD_VALUE_OBJECT,
            `Value object '${className}' has mutable property`,
            new CodeLocation(filePath, lineNumber),
            'Add readonly modifier to all properties',
            'Mutable properties violate value object immutability principle',
            line.trim()
          )
        );
      }
    }

    return results;
  }

  private checkDomainServicePurity(lines: string[], filePath: string): ReviewResult[] {
    const results: ReviewResult[] = [];

    // Check if file is in domain layer
    if (!filePath.includes('/domain/') && !filePath.includes('\\domain\\')) {
      return results;
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineNumber = i + 1;

      // Check for infrastructure imports in domain layer
      const infraImportPattern = /import\s+.*\s+from\s+['"].*(?:infrastructure|infra|adapters|repositories\/\w+Repository)['"]/;

      if (infraImportPattern.test(line)) {
        results.push(
          new ReviewResult(
            Severity.HIGH,
            Category.DDD_DOMAIN_SERVICE,
            'Domain layer imports infrastructure code',
            new CodeLocation(filePath, lineNumber),
            'Define interfaces in domain layer and implement them in infrastructure layer',
            'Violates dependency inversion principle, couples domain to infrastructure',
            line.trim()
          )
        );
      }

      // Check for direct database/HTTP client usage
      const externalDependencyPattern = /(?:axios|fetch|prisma|mongoose|sequelize|http|database)/i;
      if (externalDependencyPattern.test(line) && !line.trim().startsWith('//')) {
        results.push(
          new ReviewResult(
            Severity.HIGH,
            Category.DDD_DOMAIN_SERVICE,
            'Domain layer contains external dependency reference',
            new CodeLocation(filePath, lineNumber),
            'Use dependency injection with interfaces defined in domain layer',
            'Domain logic should not depend on external libraries directly',
            line.trim()
          )
        );
      }
    }

    return results;
  }
}