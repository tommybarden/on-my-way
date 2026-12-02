import {type CookieOptions, createServerClient} from "@supabase/ssr";
import {type NextRequest, NextResponse} from "next/server";

// Pages in app/(secure). Logged-out visitors are redirected to sign-in here:
// the layout does the same check, but Next.js renders the page in parallel with the layout,
// so the page's data (e.g. every member's phone number) would otherwise be sent in the response.
const SECURE_PATHS = ["/admin", "/dashboard", "/larm", "/profile"];

const isSecurePath = (pathname: string) =>
    SECURE_PATHS.some((path) => pathname === path || pathname.startsWith(path + "/"));

// Refreshes the user's session on every request, so expired access tokens are
// replaced and the new cookies are saved. Server Components cannot write cookies,
// so it has to happen here.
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

        // Must be called right after createServerClient: this is what refreshes the session.
        const {data: {user}} = await supabase.auth.getUser();

        if (!user && isSecurePath(request.nextUrl.pathname)) {
            const redirect = NextResponse.redirect(new URL("/sign-in", request.url));
            // Keep any cookie changes, e.g. an invalid session being cleared
            response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
            return redirect;
        }
    } catch (e) {
        // Let the request through rather than locking the user out
        console.error("Could not refresh session:", e);
    }

    return response;
};
