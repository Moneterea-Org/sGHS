import type {
  InitiatedMint,
  PendingMint,
  FailedMint,
  CompletedMint,
  MintsListResponse,
} from "./mints";
import {
  getMockMintsInitiated,
  getMockMintsPending,
  getMockMintsFailed,
  getMockMintsCompleted,
} from "./mints.mock";

export async function getMintsInitiatedServer(): Promise<MintsListResponse<InitiatedMint>> {
  return getMockMintsInitiated();
}

export async function getMintsPendingServer(): Promise<MintsListResponse<PendingMint>> {
  return getMockMintsPending();
}

export async function getMintsFailedServer(): Promise<MintsListResponse<FailedMint>> {
  return getMockMintsFailed();
}

export async function getMintsCompletedServer(): Promise<MintsListResponse<CompletedMint>> {
  return getMockMintsCompleted();
}
