import {type CookieOptions, createServerClient} from "@supabase/ssr";
import {type NextRequest, NextResponse} from "next/server";

// Sidor i app/(secure). Utloggade besökare skickas till inloggningen redan här:
// layouten gör samma kontroll, men Next.js renderar sidan parallellt med layouten,
// så sidans data (t.ex. alla medlemmars telefonnummer) skulle annars följa med svaret.
const SECURE_PATHS = ["/admin", "/dashboard", "/larm", "/profile"];

const isSecurePath = (pathname: string) =>
    SECURE_PATHS.some((path) => pathname === path || pathname.startsWith(path + "/"));

// Förnyar användarens session vid varje request så att utgångna access tokens
// byts ut och de nya cookies sparas. Server Components kan inte skriva cookies,
// så det måste ske här.
export const updateSession = async (request: NextRequest) => {
    let response = NextResponse.next({request});

    try {
        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    getAll() {
                        return request.cookies.getAll();
                    },
                    setAll(cookiesToSet: { name: string, value: string, options: CookieOptions }[]) {
                        cookiesToSet.forEach(({name, value}) =>
                            request.cookies.set(name, value),
                        );
                        response = NextResponse.next({request});
                        cookiesToSet.forEach(({name, value, options}) =>
                            response.cookies.set(name, value, options),
                        );
                    },
                },
            },
        );

        // Måste anropas direkt efter createServerClient: det är detta som förnyar sessionen.
        const {data: {user}} = await supabase.auth.getUser();

        if (!user && isSecurePath(request.nextUrl.pathname)) {
            const redirect = NextResponse.redirect(new URL("/sign-in", request.url));
            // Behåll ev. cookie-ändringar, t.ex. att en ogiltig session rensas
            response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
            return redirect;
        }
    } catch (e) {
        // Släpp igenom requesten hellre än att låsa ute användaren
        console.error("Kunde inte förnya sessionen:", e);
    }

    return response;
};
