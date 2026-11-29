"use client";

import { use } from "react";
import Link from "next/link";
import { useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, FolderOpen, Plus } from "lucide-react";
import { toast } from "sonner";

import { api, type Photo } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { PhotoGrid } from "@/components/library/photo-grid";
import { PhotoViewer } from "@/components/library/photo-viewer";
import { Skeleton } from "@/components/ui/skeleton";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const queryClient = useQueryClient();
    const [openedPhoto, setOpenedPhoto] = useState<Photo | null>(null);
    const [addPhotosOpen, setAddPhotosOpen] = useState(false);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const albumQuery = useQuery({
        queryKey: ["albums", id],
        queryFn: () => api.getAlbum(id),
    });
    const photosQuery = useQuery({
        queryKey: ["albums", id, "photos"],
        queryFn: () => api.getAlbumPhotos(id),
    });
    const pickerQuery = useInfiniteQuery({
        queryKey: ["albums", id, "available-photos"],
        queryFn: ({ pageParam }) => api.listPhotos("ACTIVE", pageParam),
        initialPageParam: 0,
        getNextPageParam: (lastPage) => lastPage.last ? undefined : lastPage.page + 1,
        enabled: addPhotosOpen,
    });
    const addPhotosMutation = useMutation({
        mutationFn: (photoIds: string[]) => api.addPhotosToAlbum(id, photoIds),
        onSuccess: () => {
            toast.success("Photos added to album");
            setSelectedIds(new Set());
            setAddPhotosOpen(false);
            queryClient.invalidateQueries({ queryKey: ["albums", id] });
            queryClient.invalidateQueries({ queryKey: ["albums", id, "photos"] });
            queryClient.invalidateQueries({ queryKey: ["albums"] });
        },
        onError: (error) => toast.error(error instanceof Error ? error.message : "Could not add photos"),
    });

    const album = albumQuery.data;
    const photos = photosQuery.data?.content ?? [];
    const albumPhotoIds = new Set(photos.map((photo) => photo.id));
    const availablePhotos = (pickerQuery.data?.pages ?? [])
        .flatMap((page) => page.content)
        .filter((photo) => !albumPhotoIds.has(photo.id));

    const togglePhoto = (photoId: string) => {
        setSelectedIds((current) => {
            const next = new Set(current);
            if (next.has(photoId)) next.delete(photoId);
            else next.add(photoId);
            return next;
        });
    };

    return (
        <div className="mx-auto w-full max-w-[1600px] space-y-6">
            <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                    <Button variant="outline" size="icon-sm" render={<Link href="/albums" aria-label="Back to albums" />}>
                        <ArrowLeft />
                    </Button>
                    <div className="min-w-0">
                        <h1 className="truncate font-heading text-2xl font-semibold tracking-tight">
                            {albumQuery.isLoading ? <Skeleton className="h-7 w-40" /> : album?.title ?? "Album"}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {photosQuery.data ? `${photosQuery.data.totalElements} photos` : "Album photos"}
                        </p>
                    </div>
                </div>
                <Button onClick={() => setAddPhotosOpen(true)}><Plus /> Add photos</Button>
            </div>

            {photosQuery.isLoading ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                    {Array.from({ length: 10 }).map((_, index) => <Skeleton key={index} className="aspect-square rounded-xl" />)}
                </div>
            ) : photosQuery.isError ? (
                <Empty className="min-h-[420px] border"><EmptyHeader><EmptyMedia variant="icon"><FolderOpen /></EmptyMedia><EmptyTitle>Couldn&apos;t load album</EmptyTitle><EmptyDescription>Check the server connection and try again.</EmptyDescription></EmptyHeader><EmptyContent><Button variant="outline" onClick={() => photosQuery.refetch()}>Try again</Button></EmptyContent></Empty>
            ) : photos.length === 0 ? (
                <Empty className="min-h-[420px] border"><EmptyHeader><EmptyMedia variant="icon"><FolderOpen /></EmptyMedia><EmptyTitle>This album is empty</EmptyTitle><EmptyDescription>Add photos from your library to begin.</EmptyDescription></EmptyHeader></Empty>
            ) : (
                <PhotoGrid
                    photos={photos}
                    selectedIds={new Set()}
                    onOpen={setOpenedPhoto}
                />
            )}

            <Dialog
                open={addPhotosOpen}
                onOpenChange={(open) => {
                    setAddPhotosOpen(open);
                    if (!open) setSelectedIds(new Set());
                }}
            >
                <DialogContent className="block max-h-[85dvh] max-w-3xl overflow-y-auto">
                    <DialogHeader className="mb-4">
                        <DialogTitle>Add photos to {album?.title ?? "album"}</DialogTitle>
                        <DialogDescription>Select photos from your active library.</DialogDescription>
                    </DialogHeader>
                    {pickerQuery.isLoading ? (
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                            {Array.from({ length: 8 }).map((_, index) => <Skeleton key={index} className="aspect-square rounded-xl" />)}
                        </div>
                    ) : pickerQuery.isError ? (
                        <Empty className="min-h-64 border">
                            <EmptyHeader>
                                <EmptyMedia variant="icon"><FolderOpen /></EmptyMedia>
                                <EmptyTitle>Couldn&apos;t load your photos</EmptyTitle>
                                <EmptyDescription>Check the server connection and try again.</EmptyDescription>
                            </EmptyHeader>
                            <EmptyContent><Button variant="outline" onClick={() => pickerQuery.refetch()}>Try again</Button></EmptyContent>
                        </Empty>
                    ) : availablePhotos.length === 0 ? (
                        <Empty className="min-h-64 border">
                            <EmptyHeader>
                                <EmptyMedia variant="icon"><FolderOpen /></EmptyMedia>
                                <EmptyTitle>No photos to add</EmptyTitle>
                                <EmptyDescription>Upload photos or remove some from this album first.</EmptyDescription>
                            </EmptyHeader>
                        </Empty>
                    ) : (
                        <>
                            <PhotoGrid photos={availablePhotos} selectedIds={selectedIds} onToggle={togglePhoto} />
                            {pickerQuery.hasNextPage && (
                                <div className="mt-4 flex justify-center">
                                    <Button
                                        variant="outline"
                                        onClick={() => pickerQuery.fetchNextPage()}
                                        disabled={pickerQuery.isFetchingNextPage}
                                    >
                                        {pickerQuery.isFetchingNextPage ? "Loading..." : "Load more photos"}
                                    </Button>
                                </div>
                            )}
                        </>
                    )}
                    <div className="mt-5 flex items-center justify-between border-t pt-4">
                        <span className="text-sm text-muted-foreground">{selectedIds.size} selected</span>
                        <Button
                            onClick={() => addPhotosMutation.mutate([...selectedIds])}
                            disabled={selectedIds.size === 0 || addPhotosMutation.isPending}
                        >
                            {addPhotosMutation.isPending ? "Adding..." : `Add ${selectedIds.size || ""} photos`}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <PhotoViewer
                key={openedPhoto?.id ?? "closed"}
                photo={openedPhoto}
                onClose={() => setOpenedPhoto(null)}
                onApplied={setOpenedPhoto}
            />
        </div>
    );
}
