// Value Object: CodeLocation

export class CodeLocation {
  constructor(
    public readonly filePath: string,
    public readonly line: number,
    public readonly column?: number
  ) {
    if (line < 1) {
      throw new Error('Line number must be greater than 0');
    }
  }

  toString(): string {
    if (this.column !== undefined) {
      return `${this.filePath}:${this.line}:${this.column}`;
    }
    return `${this.filePath}:${this.line}`;
  }

  equals(other: CodeLocation): boolean {
    return (
      this.filePath === other.filePath &&
      this.line === other.line &&
      this.column === other.column
    );
  }
}