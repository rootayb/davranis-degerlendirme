import { NextResponse } from "next/server";

// Bu modül tek başına (host projeden bağımsız) çalıştığı için REST API
// herhangi bir origin'den çağrılabilsin diye CORS izinli tutulur. Ağ
// üzerinden dışa açacaksanız kendi kimlik doğrulama/ters proxy katmanınızı
// eklemeniz gerekir — bu modül varsayılan olarak yalnızca 127.0.0.1'i dinler.
export function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

export function jsonResponse(data: unknown, init?: { status?: number }) {
  return NextResponse.json(data, { status: init?.status ?? 200, headers: corsHeaders() });
}

export function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status, headers: corsHeaders() });
}

export function optionsResponse() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}
