import type { MonteCarloConfig } from '../../types/finance';
import { runMonteCarloSimulation } from './index';

export interface MonteCarloWorkerRequest {
  requestId: number;
  config: MonteCarloConfig;
}

export interface MonteCarloWorkerResponse {
  requestId: number;
  result?: ReturnType<typeof runMonteCarloSimulation>;
  error?: string;
}

self.onmessage = (event: MessageEvent<MonteCarloWorkerRequest>) => {
  const { requestId, config } = event.data;
  try {
    const result = runMonteCarloSimulation(config);
    const response: MonteCarloWorkerResponse = { requestId, result };
    self.postMessage(response);
  } catch (err) {
    const response: MonteCarloWorkerResponse = {
      requestId,
      error: err instanceof Error ? err.message : 'Simulation failed.',
    };
    self.postMessage(response);
  }
};
