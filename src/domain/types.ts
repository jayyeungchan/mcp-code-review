// Domain types and enums

export enum Severity {
  CRITICAL = 'critical',
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low',
}

export enum Category {
  DDD_ENCAPSULATION = 'ddd-encapsulation',
  DDD_VALUE_OBJECT = 'ddd-value-object',
  DDD_DOMAIN_SERVICE = 'ddd-domain-service',
  CA_DEPENDENCY_DIRECTION = 'ca-dependency-direction',
  CA_USE_CASE_INDEPENDENCE = 'ca-use-case-independence',
  CA_INTERFACE_ISOLATION = 'ca-interface-isolation',
  CODE_QUALITY = 'code-quality',
  SECURITY = 'security',
  PERFORMANCE = 'performance',
}

export enum ReviewType {
  ARCHITECTURE = 'architecture',
  QUALITY = 'quality',
  SECURITY = 'security',
  PERFORMANCE = 'performance',
  DDD = 'ddd',
  CLEAN_ARCHITECTURE = 'clean-architecture',
  ALL = 'all',
}

export interface ReviewRule {
  id: string;
  name: string;
  severity: Severity;
  description: string;
  category: Category;
}