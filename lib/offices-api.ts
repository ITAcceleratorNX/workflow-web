import { apiTransport } from "@/lib/api-transport";
import { createOfficesApi } from "@/lib/offices/api";

export const officesApi = createOfficesApi(apiTransport);
