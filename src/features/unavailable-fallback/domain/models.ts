// types
import type { DataBackedMachineDocumentIdentity } from "@/lib/http/machine-documents";

// A Surface supplies only its fallback body and existing document identity
export interface UnavailableMachineDocumentFallback {
  readonly body: string;
  readonly identity: DataBackedMachineDocumentIdentity;
}
