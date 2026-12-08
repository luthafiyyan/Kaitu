const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "kaitu-id";
const BASE_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

type FsValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { timestampValue: string }
  | { arrayValue: { values?: FsValue[] } }
  | { mapValue: { fields?: Record<string, FsValue> } };

interface FsDocument {
  name: string;
  fields?: Record<string, FsValue>;
  createTime?: string;
  updateTime?: string;
}

function toFsValue(val: unknown): FsValue {
  if (val === null || val === undefined) {
    return { nullValue: null };
  }
  if (typeof val === "boolean") {
    return { booleanValue: val };
  }
  if (typeof val === "number") {
    if (Number.isInteger(val)) {
      return { integerValue: String(val) };
    }
    return { doubleValue: val };
  }
  if (val instanceof Date) {
    return { timestampValue: val.toISOString() };
  }
  if (typeof val === "string") {
    return { stringValue: val };
  }
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((item) => toFsValue(item)) } };
  }
  if (typeof val === "object") {
    const fields: Record<string, FsValue> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        fields[k] = toFsValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function fromFsValue(val: FsValue): unknown {
  if ("nullValue" in val) return null;
  if ("booleanValue" in val) return val.booleanValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return val.doubleValue;
  if ("timestampValue" in val) return val.timestampValue;
  if ("stringValue" in val) return val.stringValue;
  if ("arrayValue" in val) {
    return (val.arrayValue.values || []).map((v) => fromFsValue(v));
  }
  if ("mapValue" in val) {
    const obj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      obj[k] = fromFsValue(v);
    }
    return obj;
  }
  return null;
}

function docToObject<T>(doc: FsDocument): T & { id: string } {
  const id = doc.name.split("/").pop() || "";
  const obj: Record<string, unknown> = { id };
  for (const [k, v] of Object.entries(doc.fields || {})) {
    obj[k] = fromFsValue(v);
  }
  return obj as T & { id: string };
}

function toFields(data: Record<string, unknown>): Record<string, FsValue> {
  const fields: Record<string, FsValue> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) {
      fields[k] = toFsValue(v);
    }
  }
  return fields;
}

function authHeaders(idToken?: string): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (idToken) {
    headers["Authorization"] = `Bearer ${idToken}`;
  }
  return headers;
}

export async function fsGetDoc<T>(
  collection: string,
  docId: string,
  idToken?: string
): Promise<(T & { id: string }) | null> {
  const res = await fetch(`${BASE_URL}/${collection}/${encodeURIComponent(docId)}`, {
    headers: authHeaders(idToken),
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    console.error("Firestore fsGetDoc error:", collection, docId, res.status, await res.text().catch(() => ""));
    return null;
  }
  const doc = (await res.json()) as FsDocument;
  return docToObject<T>(doc);
}

export async function fsSetDoc<T>(
  collection: string,
  docId: string,
  data: Record<string, unknown>,
  idToken?: string
): Promise<(T & { id: string }) | null> {
  const res = await fetch(`${BASE_URL}/${collection}/${encodeURIComponent(docId)}`, {
    method: "PATCH",
    headers: authHeaders(idToken),
    body: JSON.stringify({ fields: toFields(data) }),
  });
  if (!res.ok) {
    console.error("Firestore fsSetDoc error:", collection, docId, res.status, await res.text().catch(() => ""));
    return null;
  }
  const doc = (await res.json()) as FsDocument;
  return docToObject<T>(doc);
}

export async function fsCreateDoc<T>(
  collection: string,
  data: Record<string, unknown>,
  idToken?: string,
  customId?: string
): Promise<(T & { id: string }) | null> {
  const url = customId
    ? `${BASE_URL}/${collection}?documentId=${encodeURIComponent(customId)}`
    : `${BASE_URL}/${collection}`;
  const res = await fetch(url, {
    method: "POST",
    headers: authHeaders(idToken),
    body: JSON.stringify({ fields: toFields(data) }),
  });
  if (!res.ok) {
    console.error("Firestore fsCreateDoc error:", collection, customId || "", res.status, await res.text().catch(() => ""));
    return null;
  }
  const doc = (await res.json()) as FsDocument;
  return docToObject<T>(doc);
}

export async function fsPatchDoc<T>(
  collection: string,
  docId: string,
  data: Record<string, unknown>,
  idToken?: string
): Promise<(T & { id: string }) | null> {
  const keys = Object.keys(data).filter((k) => data[k] !== undefined);
  if (keys.length === 0) return fsGetDoc<T>(collection, docId, idToken);

  const params = keys.map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join("&");
  const res = await fetch(
    `${BASE_URL}/${collection}/${encodeURIComponent(docId)}?${params}`,
    {
      method: "PATCH",
      headers: authHeaders(idToken),
      body: JSON.stringify({ fields: toFields(data) }),
    }
  );
  if (!res.ok) {
    console.error("Firestore fsPatchDoc error:", collection, docId, res.status, await res.text().catch(() => ""));
    return null;
  }
  const doc = (await res.json()) as FsDocument;
  return docToObject<T>(doc);
}

export async function fsDeleteDoc(
  collection: string,
  docId: string,
  idToken?: string
): Promise<boolean> {
  const res = await fetch(`${BASE_URL}/${collection}/${encodeURIComponent(docId)}`, {
    method: "DELETE",
    headers: authHeaders(idToken),
  });
  return res.ok;
}

export interface FsFilter {
  field: string;
  op: "EQUAL" | "GREATER_THAN_OR_EQUAL" | "IN";
  value: unknown;
}

export async function fsQuery<T>(
  collection: string,
  filters: FsFilter[],
  options?: {
    idToken?: string;
    limit?: number;
    orderBy?: { field: string; direction?: "ASCENDING" | "DESCENDING" };
  }
): Promise<Array<T & { id: string }>> {
  const structuredQuery: Record<string, unknown> = {
    from: [{ collectionId: collection }],
  };

  if (filters.length === 1) {
    const f = filters[0];
    structuredQuery.where = {
      fieldFilter: {
        field: { fieldPath: f.field },
        op: f.op,
        value: toFsValue(f.value),
      },
    };
  } else if (filters.length > 1) {
    structuredQuery.where = {
      compositeFilter: {
        op: "AND",
        filters: filters.map((f) => ({
          fieldFilter: {
            field: { fieldPath: f.field },
            op: f.op,
            value: toFsValue(f.value),
          },
        })),
      },
    };
  }

  if (options?.orderBy) {
    structuredQuery.orderBy = [
      {
        field: { fieldPath: options.orderBy.field },
        direction: options.orderBy.direction || "ASCENDING",
      },
    ];
  }

  if (options?.limit) {
    structuredQuery.limit = options.limit;
  }

  const res = await fetch(`${BASE_URL}:runQuery`, {
    method: "POST",
    headers: authHeaders(options?.idToken),
    body: JSON.stringify({ structuredQuery }),
    cache: "no-store",
  });

  if (!res.ok) return [];
  const rows = (await res.json()) as Array<{ document?: FsDocument }>;
  return rows
    .filter((r): r is { document: FsDocument } => Boolean(r.document))
    .map((r) => docToObject<T>(r.document));
}
