import { Capability } from '../capabilities/capability';

export class CapabilityRegistry {
  private capabilities = new Map<string, Capability<Record<string, unknown>>>();

  register(capability: Capability<unknown>): void {
    this.capabilities.set(capability.id, capability as Capability<Record<string, unknown>>);
  }

  get<P = Record<string, unknown>>(id: string): Capability<P> | undefined {
    return this.capabilities.get(id) as unknown as Capability<P> | undefined;
  }

  list(): Capability<Record<string, unknown>>[] {
    return Array.from(this.capabilities.values());
  }

  has(id: string): boolean {
    return this.capabilities.has(id);
  }
}

export const capabilityRegistry = new CapabilityRegistry();
