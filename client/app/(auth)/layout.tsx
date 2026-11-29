import { GuestGuard } from "@/components/auth/guest-guard";
import { Card, CardContent } from "@/components/ui/card";
import { ModeToggle } from "@/components/ui/mode-toggle";
import Link from "next/link";
import Image from "next/image";
import React from "react";

const AuthLayout = ({children}: {children: React.ReactNode}) => {
    return (
        <GuestGuard>
            <div className="relative flex min-h-full flex-col items-center justify-center overflow-hidden bg-background px-4 py-10">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent" />
                <div className="absolute right-4 top-4">
                    <ModeToggle />
                </div>

                <div className="relative mb-8 text-center">
                    <Link href="/" className="inline-flex items-center gap-2 text-2xl font-semibold tracking-tight text-foreground">
                        <span className="flex size-9 items-center justify-center overflow-hidden rounded-xl bg-primary/10">
                            <Image src="/logo1.png" alt="" width={36} height={36} />
                        </span>
                        <span>foto</span>
                    </Link>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Store, organize and edit your memories
                    </p>
                </div>

                <Card className="relative w-full max-w-md border-border/70 bg-card/90 shadow-lg backdrop-blur-sm">
                    <CardContent className="pt-6">{children}</CardContent>
                </Card>
            </div>
        </GuestGuard>
    )
}

export default AuthLayout