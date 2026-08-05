import { Frame } from '../core/frame';

export const BROKER_ENABLED = false; // Feature flag OFF in Phase 1

export interface BrokerClient {
  boost(capabilityId: string, frame: Frame, params: Record<string, unknown>): Promise<Frame>;
  isAvailable(): boolean;
}

export class StubBrokerClient implements BrokerClient {
  isAvailable(): boolean {
    return BROKER_ENABLED;
  }

  async boost(
    capabilityId: string,
    frame: Frame,
    params: Record<string, unknown>
  ): Promise<Frame> {
    if (!BROKER_ENABLED) {
      throw new Error(`Cloud boost for ${capabilityId} with ${Object.keys(params).length} params is coming in Phase 2.`);
    }
    return frame;
  }
}

export const brokerClient = new StubBrokerClient();
