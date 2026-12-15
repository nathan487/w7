export interface ApiResponse {
  status: number;
  body: unknown;
  raw?: boolean;
}

export interface HandleInput {
  method?: string;
  path?: string;
  params?: URLSearchParams;
  body?: unknown;
}

export interface MockApi {
  handle(input: HandleInput): Promise<ApiResponse>;
  reset(): void;
}

export function createMockApi(): MockApi;
