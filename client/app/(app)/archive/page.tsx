"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, RotateCcw, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { photoKeys } from "@/lib/query-keys";
import { PhotoGrid } from "@/components/library/photo-grid";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

export default function ArchivePage() {
    const queryClient = useQueryClient();
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const query = useQuery({
        queryKey: photoKeys.status("ARCHIVE"),
        queryFn: () => api.listPhotos("ARCHIVE"),
    });

    const invalidate = () => queryClient.invalidateQueries({ queryKey: photoKeys.all });
    const restoreMutation = useMutation({
        mutationFn: (ids: string[]) => api.restorePhotos(ids),
        onSuccess: () => {
            toast.success("Photos restored");
            setSelectedIds(new Set());
            invalidate();
        },
    });
    const trashMutation = useMutation({
        mutationFn: (ids: string[]) => api.trashPhotos(ids),
        onSuccess: () => {
            toast.success("Photos moved to trash");
            setSelectedIds(new Set());
            invalidate();
        },
    });

    const toggle = (id: string) => setSelectedIds((current) => {
        const next = new Set(current);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
    });
    const photos = query.data?.content ?? [];

    return (
        <div className="mx-auto w-full max-w-[1600px] space-y-6">
            <div>
                <h1 className="font-heading text-2xl font-semibold tracking-tight">Archive</h1>
                <p className="mt-1 text-sm text-muted-foreground">Photos kept out of your main library.</p>
            </div>

            {selectedIds.size > 0 && (
                <div className="sticky top-[65px] z-10 flex items-center gap-2 rounded-xl border bg-popover/95 p-2 shadow-sm backdrop-blur md:top-4">
                    <Button variant="ghost" size="icon-sm" onClick={() => setSelectedIds(new Set())} aria-label="Clear selection"><X /></Button>
                    <span className="mr-auto text-sm font-medium">{selectedIds.size} selected</span>
                    <Button variant="outline" size="sm" onClick={() => restoreMutation.mutate([...selectedIds])}>
                        <RotateCcw /> Restore
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => trashMutation.mutate([...selectedIds])}>
                        <Trash2 /> Trash
                    </Button>
                </div>
            )}

            {query.isLoading ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                    {Array.from({ length: 10 }).map((_, index) => <Skeleton key={index} className="aspect-square rounded-xl" />)}
                </div>
            ) : query.isError ? (
                <Empty className="min-h-[420px] border"><EmptyHeader><EmptyMedia variant="icon"><Archive /></EmptyMedia><EmptyTitle>Couldn&apos;t load archive</EmptyTitle><EmptyDescription>Check the server connection and try again.</EmptyDescription></EmptyHeader><EmptyContent><Button variant="outline" onClick={() => query.refetch()}>Try again</Button></EmptyContent></Empty>
            ) : photos.length === 0 ? (
                <Empty className="min-h-[420px] border"><EmptyHeader><EmptyMedia variant="icon"><Archive /></EmptyMedia><EmptyTitle>Archive is empty</EmptyTitle><EmptyDescription>Archived photos will appear here.</EmptyDescription></EmptyHeader></Empty>
            ) : (
                <PhotoGrid photos={photos} selectedIds={selectedIds} onToggle={toggle} />
            )}
        </div>
    );
}