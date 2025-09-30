// Infrastructure: Clean Architecture Analyzer

import { ICodeAnalyzer } from '../../domain/services/ICodeAnalyzer.js';
import { ReviewResult } from '../../domain/value-objects/ReviewResult.js';
import { CodeLocation } from '../../domain/value-objects/CodeLocation.js';
import { Severity, Category, ReviewType } from '../../domain/types.js';

export class CleanArchitectureAnalyzer implements ICodeAnalyzer {
  supports(reviewType: ReviewType): boolean {
    return (
      reviewType === ReviewType.CLEAN_ARCHITECTURE ||
      reviewType === ReviewType.ARCHITECTURE ||
      reviewType === ReviewType.ALL
    );
  }

  analyze(code: string, filePath: string): ReviewResult[] {
    const results: ReviewResult[] = [];
    const lines = code.split('\n');

    // Rule 1: Check dependency direction
    results.push(...this.checkDependencyDirection(lines, filePath));

    // Rule 2: Check use case independence
    results.push(...this.checkUseCaseIndependence(lines, filePath));

    // Rule 3: Check interface isolation
    results.push(...this.checkInterfaceIsolation(lines, filePath));

    return results;
  }

  private checkDependencyDirection(lines: string[], filePath: string): ReviewResult[] {
    const results: ReviewResult[] = [];

    // Determine current layer from file path
    const currentLayer = this.getLayerFromPath(filePath);
    if (!currentLayer) return results;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineNumber = i + 1;

      // Extract import statements
      const importMatch = line.match(/import\s+.*\s+from\s+['"](.*)['"]/);
      if (!importMatch) continue;

      const importPath = importMatch[1];
      const importedLayer = this.getLayerFromPath(importPath);

      if (!importedLayer) continue;

      // Check if dependency direction is correct
      if (this.violatesDependencyRule(currentLayer, importedLayer)) {
        results.push(
          new ReviewResult(
            Severity.CRITICAL,
            Category.CA_DEPENDENCY_DIRECTION,
            `${currentLayer} layer imports from ${importedLayer} layer (wrong direction)`,
            new CodeLocation(filePath, lineNumber),
            `Dependencies must point inward: interface → application → domain. Refactor to use dependency inversion`,
            'Violates Clean Architecture dependency rule, creates tight coupling',
            line.trim()
          )
        );
      }
    }

    return results;
  }

  private checkUseCaseIndependence(lines: string[], filePath: string): ReviewResult[] {
    const results: ReviewResult[] = [];

    // Check if this is a use case file
    if (!filePath.includes('use-case') && !filePath.includes('UseCase')) {
      return results;
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineNumber = i + 1;

      // Check for framework dependencies in use cases
      const frameworkPattern = /import\s+.*\s+from\s+['"](?:express|koa|fastify|nestjs|@nestjs|react|vue|angular|next)/;

      if (frameworkPattern.test(line)) {
        results.push(
          new ReviewResult(
            Severity.HIGH,
            Category.CA_USE_CASE_INDEPENDENCE,
            'Use case imports framework library',
            new CodeLocation(filePath, lineNumber),
            'Use cases should be framework-independent. Use adapter pattern or dependency injection',
            'Tight coupling to framework makes use cases hard to test and reuse',
            line.trim()
          )
        );
      }

      // Check for direct HTTP/database library usage
      const infraLibraryPattern = /(?:axios|fetch|express\.Request|express\.Response|prisma|mongoose|typeorm)/i;
      if (infraLibraryPattern.test(line) && !line.trim().startsWith('//')) {
        results.push(
          new ReviewResult(
            Severity.HIGH,
            Category.CA_USE_CASE_INDEPENDENCE,
            'Use case depends on infrastructure library',
            new CodeLocation(filePath, lineNumber),
            'Define interfaces in application/domain layer, implement in infrastructure',
            'Use cases should not know about infrastructure details',
            line.trim()
          )
        );
      }
    }

    return results;
  }

  private checkInterfaceIsolation(lines: string[], filePath: string): ReviewResult[] {
    const results: ReviewResult[] = [];

    // Check if interface is defined in outer layers but used in inner layers
    if (filePath.includes('/infrastructure/') || filePath.includes('\\infrastructure\\')) {
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const lineNumber = i + 1;

        // Check for interface definitions in infrastructure layer
        if (/(?:interface|abstract\s+class)\s+I[A-Z]\w+/.test(line)) {
          results.push(
            new ReviewResult(
              Severity.MEDIUM,
              Category.CA_INTERFACE_ISOLATION,
              'Interface defined in infrastructure layer',
              new CodeLocation(filePath, lineNumber),
              'Define interfaces in domain or application layer, implement in infrastructure',
              'Interfaces should be owned by inner layers, not outer layers',
              line.trim()
            )
          );
        }
      }
    }

    return results;
  }

  private getLayerFromPath(path: string): string | null {
    const normalizedPath = path.replace(/\\/g, '/').toLowerCase();

    if (normalizedPath.includes('/domain/')) return 'domain';
    if (normalizedPath.includes('/application/')) return 'application';
    if (normalizedPath.includes('/infrastructure/') || normalizedPath.includes('/infra/'))
      return 'infrastructure';
    if (normalizedPath.includes('/interface/') || normalizedPath.includes('/presentation/'))
      return 'interface';

    return null;
  }

  private violatesDependencyRule(from: string, to: string): boolean {
    // Clean Architecture layer hierarchy (inner to outer)
    const layerOrder = ['domain', 'application', 'infrastructure', 'interface'];
    const fromIndex = layerOrder.indexOf(from);
    const toIndex = layerOrder.indexOf(to);

    // Violation: outer layer importing inner layer is OK, inner importing outer is NOT
    // fromIndex should be >= toIndex (can import same or inner layers)
    return fromIndex < toIndex;
  }
}