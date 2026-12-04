import { getFunctionConfig } from "@/app/actions/auth";
import { NextRequest, NextResponse } from "next/server";
import { getOrigin } from "../start/route";

async function syncOAuthUserWithAzure(payload: {
    provider: string,
    providerUserId: string,
    email: string|null,
    suggestedUsername: string
}): Promise<string|null> {
    const {BASE_URL, FUNCTION_KEY} = await getFunctionConfig();

    const res = await fetch(`${BASE_URL}oauth-login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-functions-key": FUNCTION_KEY,
        },
        body: JSON.stringify(payload),
        cache: "no-store",
    });

    if(!res.ok) {
        return null
    }

    const data = (await res.json().catch(()=> null)) as {User?:string} | null
    return data?.User ? String(data.User) : payload.suggestedUsername
}

export async function GET(req:NextRequest, context: {params: Promise<{provider:string}>}) {
    const { provider } = await context.params;
    const origin = getOrigin(req);
    const callbackUrl = `${origin}/api/auth/${provider}/callback`;

    const code = req.nextUrl.searchParams.get("code");
    const state = req.nextUrl.searchParams.get("state");
    const storedState = req.cookies.get("oauth_state")?.value;

    if (!code || !state || !storedState || state !== storedState) {
        console.log("Code failed.");
        return NextResponse.redirect(`${origin}`);
    }

    let providerUserId = "";
    let email: string | null = null;
    let suggestedUsername = "";

    try {
        if (provider === "github") {
            const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                Accept: "application/json",
                },
                body: JSON.stringify({
                    client_id: process.env.GITHUB_CLIENT_ID,
                    client_secret: process.env.GITHUB_CLIENT_SECRET,
                    code,
                    redirect_uri: callbackUrl,
                }),
                cache: "no-store",
            });

            const tokenData = (await tokenRes.json()) as { access_token?: string };
            if (!tokenData.access_token) {
                console.log("Token failed.");
                return NextResponse.redirect(`${origin}`)
            }

            const authHeaders = {
                Authorization: `Bearer ${tokenData.access_token}`,
                Accept: "application/vnd.github+json",
            };

            const userRes = await fetch("https://api.github.com/user", {
                headers: authHeaders,
                cache: "no-store",
            });
            const ghUser = (await userRes.json()) as {
                id?: number,
                login?: string,
                email?: string | null,
            };

            if (!ghUser.id) {
                console.log("User failed.");
                return NextResponse.redirect(`${origin}`)
            }

            email = ghUser.email ?? null;
            if (!email) {
                const emailsRes = await fetch("https://api.github.com/user/emails", {
                    headers: authHeaders,
                    cache: "no-store",
                });
            if (emailsRes.ok) {
                const emails = (await emailsRes.json()) as Array<{
                    email: string;
                    primary: boolean;
                    verified: boolean;
                }>;
                const primary = emails.find((e) => e.primary && e.verified) ?? emails[0];
                    email = primary?.email ?? null;
                }
            }

            providerUserId = String(ghUser.id);
            suggestedUsername = ghUser.login || email?.split("@")[0] || `gh_${ghUser.id}`;
        } else {
            return NextResponse.redirect(`${origin}`)
        }
        const sessionUsername = await syncOAuthUserWithAzure({
            provider,
            providerUserId,
            email,
            suggestedUsername,
        });

        if (!sessionUsername) {
            console.log("Session failed.");
            return NextResponse.redirect(`${origin}`)
        }

        const res = NextResponse.redirect(`${origin}/`);
        res.cookies.delete("oauth_state");
        res.cookies.set("session_user", sessionUsername, {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: 60 * 60 * 24 * 7,
        });

        return res;
    } catch(e) {
        console.log(e instanceof Error ? e.message : "");
        return NextResponse.redirect(`${origin}`)
    }
}
