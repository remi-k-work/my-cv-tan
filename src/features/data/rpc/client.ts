// services, features, and other libraries
import { makeRpcClient } from "@/services/rpc";
import { RpcData } from "./requests";

export class RpcDataClient extends makeRpcClient("my-cv-v4-tan/features/data/rpc/RpcDataClient", RpcData, "/api/rpc/data") {}
