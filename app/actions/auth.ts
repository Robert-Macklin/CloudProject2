"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type AuthFromState = {
    error: string | null;
    success: string | null;
}

function getFunctionConfig() {
    const BASE_URL = process.env.NEXT_PUBLIC_AZURE_FUNCTION_URL;
    const FUNCTION_KEY = process.env.AZURE_FUNCTIONS_KEY;

    if (!BASE_URL || !FUNCTION_KEY) {
        throw new Error("MISSING AZURE ENV")
    }
    return {BASE_URL,FUNCTION_KEY}
}

async function postToFunction(route: "register" | "login", payload: {User:string; Password: string}) {
    const {BASE_URL,FUNCTION_KEY} = getFunctionConfig()
    const res = await fetch(`${BASE_URL}${route}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-functions-key": FUNCTION_KEY,
    },
    body: JSON.stringify(payload),
    cache: "no-store",
    });

    const rawText = await res.text();
    let parsed: Record<string, unknown> | null = null;
    try {
        parsed = JSON.parse(rawText)
    } catch {

    }

    return {ok: res.ok, status: res.status, parsed, rawText}
}

export async function signupAction(_prevState: AuthFromState, formData: FormData): Promise<AuthFromState> {
    const username = String(formData.get("username") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    if (!username || password.length < 8) {
        return {error: "Username and a password with at least 8 characters are required.", success: null}
    }

    const result = await postToFunction("register", {User: username, Password: password});

    if (!result.ok || !result.parsed?.authentucated) {
        return {error: result.rawText || "Could not create account.", success: null}
    }

    return {error: null, success: `Account created for ${username}. You may now login`}
}

export async function loginAction(_prevState: AuthFromState, formData: FormData): Promise<AuthFromState> {
    const username = String(formData.get("username") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    if (!username || !password) {
        return {error: "Username and password required.", success: null}
    }

    const result = await postToFunction("login", {User: username, Password: password});

    console.log(result.ok)

    if (!result.ok) {
        return {error: "Invalid username or password", success: null}
    }

    const cookieStore = await cookies();
    cookieStore.set("session_user",String(result.parsed?.User ?? username), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7
    })

    redirect("/")
}

export async function logoutAction() {
    const cookieStore = await cookies()
    cookieStore.delete("session_user")
    redirect("/auth")
}

export async function getCurrentUser(): Promise<string | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("session_user");

  if (!sessionCookie?.value) {
    return null;
  }

  return sessionCookie.value;
}