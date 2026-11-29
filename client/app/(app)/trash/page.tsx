"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCcw, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { photoKeys } from "@/lib/query-keys";
import { PhotoGrid } from "@/components/library/photo-grid";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export default function TrashPage() {
    const queryClient = useQueryClient();
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [deleteOpen, setDeleteOpen] = useState(false);
    const query = useQuery({
        queryKey: photoKeys.status("TRASH"),
        queryFn: () => api.listPhotos("TRASH"),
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
    const deleteMutation = useMutation({
        mutationFn: (ids: string[]) => api.permanentlyDeletePhotos(ids),
        onSuccess: () => {
            toast.success("Photos permanently deleted");
            setDeleteOpen(false);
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
                <h1 className="font-heading text-2xl font-semibold tracking-tight">Trash</h1>
                <p className="mt-1 text-sm text-muted-foreground">Restore photos or remove them permanently.</p>
            </div>

            {selectedIds.size > 0 && (
                <div className="sticky top-[65px] z-10 flex items-center gap-2 rounded-xl border bg-popover/95 p-2 shadow-sm backdrop-blur md:top-4">
                    <Button variant="ghost" size="icon-sm" onClick={() => setSelectedIds(new Set())} aria-label="Clear selection"><X /></Button>
                    <span className="mr-auto text-sm font-medium">{selectedIds.size} selected</span>
                    <Button variant="outline" size="sm" onClick={() => restoreMutation.mutate([...selectedIds])}>
                        <RotateCcw /> Restore
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}>
                        <Trash2 /> Delete
                    </Button>
                </div>
            )}

            {query.isLoading ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                    {Array.from({ length: 10 }).map((_, index) => <Skeleton key={index} className="aspect-square rounded-xl" />)}
                </div>
            ) : query.isError ? (
                <Empty className="min-h-[420px] border"><EmptyHeader><EmptyMedia variant="icon"><Trash2 /></EmptyMedia><EmptyTitle>Couldn&apos;t load trash</EmptyTitle><EmptyDescription>Check the server connection and try again.</EmptyDescription></EmptyHeader><EmptyContent><Button variant="outline" onClick={() => query.refetch()}>Try again</Button></EmptyContent></Empty>
            ) : photos.length === 0 ? (
                <Empty className="min-h-[420px] border"><EmptyHeader><EmptyMedia variant="icon"><Trash2 /></EmptyMedia><EmptyTitle>Trash is empty</EmptyTitle><EmptyDescription>Deleted photos will appear here.</EmptyDescription></EmptyHeader></Empty>
            ) : (
                <PhotoGrid photos={photos} selectedIds={selectedIds} onToggle={toggle} />
            )}

            <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete permanently?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete {selectedIds.size} selected {selectedIds.size === 1 ? "photo" : "photos"}.
                            This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={() => deleteMutation.mutate([...selectedIds])}>
                            Delete permanently
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}