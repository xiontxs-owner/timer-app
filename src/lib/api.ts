import { NextResponse } from "next/server";

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function unauthorized() {
  return jsonError("Autenticación requerida", 401);
}

export function notFound(message = "Objetivo no localizado") {
  return jsonError(message, 404);
}
