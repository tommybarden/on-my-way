'use client'

import {User} from "@/utils/types";
import {createContext, ReactNode, useContext} from "react";

const UsersContext = createContext<Record<string, User> | null>(null);

// All users, keyed by user id.
export function UsersProvider({users, children}: { users: Record<string, User>; children: ReactNode }) {
    return <UsersContext.Provider value={users}>{children}</UsersContext.Provider>;
}

export function useUsers() {
    const users = useContext(UsersContext);

    if (!users) {
        throw new Error("useUsers must be used inside <UsersProvider>");
    }

    return users;
}
