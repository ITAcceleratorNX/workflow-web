import type { ApiMethod, ApiResponse, ApiTransport } from "@/lib/api-transport";
import type { CurrentOrganization } from "@/lib/organizations/types";
import type { ManagedOffice, NewOffice, OfficeBoard, OfficeChange, OfficePhoto } from "./types";

/** С файлом — multipart, где пустое значение отправляют пустой строкой; без файла — обычный JSON. */
function officeBody(fields: NewOffice | OfficeChange, photo: OfficePhoto) {
  if (!photo) return { body: photo === null ? { ...fields, photo } : fields };
  const body = new FormData();
  for (const [field, value] of Object.entries(fields)) body.append(field, value === null ? "" : String(value));
  body.append("photo", photo);
  return { body, headers: { "Content-Type": "multipart/form-data" } };
}

/** API «Управления офисом». Транспорт подставляет `lib/offices-api.ts`, тесты — свой. */
export function createOfficesApi(transport: ApiTransport) {
  const save = (method: ApiMethod, path: string, fields: NewOffice | OfficeChange, photo: OfficePhoto) =>
    transport<ManagedOffice>(path, { method, ...officeBody(fields, photo) });
  const move = (id: number, action: "archive" | "restore") => transport<ManagedOffice>(`/offices/${id}/${action}`, { method: "POST" });

  return {
    /** Действующие и архивные БЦ и занятые места: каждое действие меняет всё это сразу. */
    board: async (signal?: AbortSignal): Promise<ApiResponse<OfficeBoard>> => {
      const [active, archived, organization] = await Promise.all([
        transport<ManagedOffice[]>("/offices", { signal }),
        transport<ManagedOffice[]>("/offices", { params: { status: "archived" }, signal }),
        transport<CurrentOrganization>("/organizations/current", { signal }),
      ]);
      if (!active.ok) return active;
      if (!archived.ok) return archived;
      if (!organization.ok) return organization;
      const { usage, office_refusal: refusal } = organization.data;
      return { ok: true, data: { active: active.data, archived: archived.data, usage, refusal } };
    },
    create: (office: NewOffice, photo?: OfficePhoto) => save("POST", "/offices", office, photo ?? undefined),
    change: (id: number, change: OfficeChange, photo: OfficePhoto) => save("PUT", `/offices/${id}`, change, photo),
    archive: (id: number) => move(id, "archive"),
    restore: (id: number) => move(id, "restore"),
  };
}
