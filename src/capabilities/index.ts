import { capabilityRegistry } from '../core/registry';
import { bgRemoveCapability } from './bg-remove';
import { enhanceCapability } from './enhance';
import { convertCapability } from './convert';
import { cropCapability } from './crop';
import { filtersCapability } from './filters';

export function registerAllCapabilities(): void {
  capabilityRegistry.register(convertCapability);
  capabilityRegistry.register(cropCapability);
  capabilityRegistry.register(filtersCapability);
  capabilityRegistry.register(enhanceCapability);
  capabilityRegistry.register(bgRemoveCapability);
}

// Automatically register capabilities on module load
registerAllCapabilities();

export {
  bgRemoveCapability,
  enhanceCapability,
  convertCapability,
  cropCapability,
  filtersCapability,
};
