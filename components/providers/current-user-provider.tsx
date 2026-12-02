'use client'

import {User} from "@/utils/types";
import {createContext, ReactNode, useContext} from "react";

const CurrentUserContext = createContext<User | null>(null);

// The logged-in user. Provided in app/(secure)/layout.tsx, so it is available on every secure page.
export function CurrentUserProvider({user, children}: { user: User; children: ReactNode }) {
    return <CurrentUserContext.Provider value={user}>{children}</CurrentUserContext.Provider>;
}

export function useCurrentUser() {
    const user = useContext(CurrentUserContext);

    if (!user) {
        throw new Error("useCurrentUser must be used inside <CurrentUserProvider>");
    }

    return user;
}
