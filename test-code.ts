// Test code with intentional DDD and Clean Architecture violations

export class User {
  // Violation: Public array field (DDD Encapsulation)
  public orders: Order[] = [];

  constructor(private name: string) {}

  // Violation: Returning mutable array directly (DDD Encapsulation)
  getOrders(): Order[] {
    return this.orders;
  }
}

// Violation: Mutable value object (DDD Value Object Immutability)
export class Address {
  constructor(public street: string, public city: string) {}

  // Violation: Setter in value object
  setStreet(street: string) {
    this.street = street;
  }
}

// Violation: Domain service importing infrastructure
import { PrismaClient } from '@prisma/client';

export class UserService {
  // Violation: Direct infrastructure dependency
  constructor(private prisma: PrismaClient) {}

  async createUser(name: string) {
    return await this.prisma.user.create({ data: { name } });
  }
}

class Order {
  constructor(public id: string) {}
}