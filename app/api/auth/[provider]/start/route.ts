import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto"

export function getOrigin(req:NextRequest) {
    return process.env.NEXT_PUBLIC_APP_URL //|| req.nextUrl.origin
}

export async function GET(req:NextRequest, context: {params: Promise<{provider:string}>}) {
    const {provider} = await context.params
    const origin = getOrigin(req)
    const callbackUrl = `${origin}/api/auth/${provider}/callback`

    const state = crypto.randomBytes(24).toString("hex")
    let authUrl: string

    if(provider == "github") {
        const clientId = process.env.GITHUB_CLIENT_ID

        if(!clientId) {
            return NextResponse.redirect(`${origin}`)
        }
        
        const params = new URLSearchParams({
            client_id: clientId,
            redirect_uri: callbackUrl,
            scope: "read:user user:email",
            state
        })
        authUrl = `https://github.com/login/oauth/authorize?${params.toString()}`
    } else {
        return NextResponse.redirect(`${origin}`)
    }

    const res = NextResponse.redirect(authUrl)
    res.cookies.set("oauth_state",state, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV == "production",
        path: "/",
        maxAge: 60 * 10
    })

    return res
}
