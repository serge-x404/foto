"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "../ui/spinner";
import { useAuth, useCurrentUser } from "@/hooks/use-auth";

type AuthGuardProps = {
    children: React.ReactNode;
    redirectTo?: string;
};

export function AuthGuard({ children, redirectTo = "/login" }: AuthGuardProps) {
    const router = useRouter();
    const { isReady, isLoggedIn } = useAuth();
    const { isLoading } = useCurrentUser();

    useEffect(() => {
        if(isReady && !isLoggedIn) {
            router.replace(redirectTo);
        }
    }, [isReady, isLoggedIn, redirectTo, router]);

    if(!isReady || !isLoggedIn || isLoading) {
        return (
            <div className="flex min-h-full items-center justify-center bg-background text-muted-foreground">
                <Spinner className="size-6" />
            </div>
        );
    }

    return children;
}