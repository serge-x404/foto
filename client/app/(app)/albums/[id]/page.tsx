"use client";

import { use } from "react";
import Link from "next/link";
import { useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, FolderMinus, FolderOpen, Plus, X } from "lucide-react";
import { toast } from "sonner";

import { api, type Photo } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { PhotoGrid } from "@/components/library/photo-grid";
import { PhotoViewer } from "@/components/library/photo-viewer";
import { Skeleton } from "@/components/ui/skeleton";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const queryClient = useQueryClient();
    const [openedPhoto, setOpenedPhoto] = useState<Photo | null>(null);
    const [addPhotosOpen, setAddPhotosOpen] = useState(false);
    const [pickerSelectedIds, setPickerSelectedIds] = useState<Set<string>>(new Set());
    const [selectedPhotoIds, setSelectedPhotoIds] = useState<Set<string>>(new Set());
    const [removePhotosOpen, setRemovePhotosOpen] = useState(false);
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
            setPickerSelectedIds(new Set());
            setAddPhotosOpen(false);
            queryClient.invalidateQueries({ queryKey: ["albums", id] });
            queryClient.invalidateQueries({ queryKey: ["albums", id, "photos"] });
            queryClient.invalidateQueries({ queryKey: ["albums"] });
        },
        onError: (error) => toast.error(error instanceof Error ? error.message : "Could not add photos"),
    });
    const removePhotosMutation = useMutation({
        mutationFn: async (photoIds: string[]) => {
            const results = await Promise.allSettled(
                photoIds.map((photoId) => api.removePhotoFromAlbum(id, photoId)),
            );
            return {
                removedIds: photoIds.filter((_, index) => results[index].status === "fulfilled"),
                failedCount: results.filter((result) => result.status === "rejected").length,
            };
        },
        onSuccess: ({ removedIds, failedCount }) => {
            if (removedIds.length > 0) {
                toast.success(`${removedIds.length} ${removedIds.length === 1 ? "photo" : "photos"} removed from album`);
            }
            if (failedCount > 0) {
                toast.error(`${failedCount} ${failedCount === 1 ? "photo" : "photos"} could not be removed`);
            }
            setSelectedPhotoIds((current) => new Set([...current].filter((photoId) => !removedIds.includes(photoId))));
            setRemovePhotosOpen(false);
            queryClient.invalidateQueries({ queryKey: ["albums", id] });
            queryClient.invalidateQueries({ queryKey: ["albums", id, "photos"] });
            queryClient.invalidateQueries({ queryKey: ["albums"] });
        },
        onError: (error) => toast.error(error instanceof Error ? error.message : "Could not remove photos"),
    });

    const album = albumQuery.data;
    const photos = photosQuery.data?.content ?? [];
    const albumPhotoIds = new Set(photos.map((photo) => photo.id));
    const availablePhotos = (pickerQuery.data?.pages ?? [])
        .flatMap((page) => page.content)
        .filter((photo) => !albumPhotoIds.has(photo.id));

    const togglePickerPhoto = (photoId: string) => {
        setPickerSelectedIds((current) => {
            const next = new Set(current);
            if (next.has(photoId)) next.delete(photoId);
            else next.add(photoId);
            return next;
        });
    };
    const toggleSelectedPhoto = (photoId: string) => {
        setSelectedPhotoIds((current) => {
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

            {selectedPhotoIds.size > 0 && (
                <div className="sticky top-[65px] z-10 flex items-center gap-2 rounded-xl border border-border bg-popover/95 p-2 shadow-sm backdrop-blur md:top-4">
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setSelectedPhotoIds(new Set())}
                        aria-label="Clear selection"
                    >
                        <X className="size-4" />
                    </Button>
                    <span className="mr-auto text-sm font-medium">{selectedPhotoIds.size} selected</span>
                    <Button variant="destructive" size="sm" onClick={() => setRemovePhotosOpen(true)}>
                        <FolderMinus className="size-4" /> Remove from album
                    </Button>
                </div>
            )}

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
                    selectedIds={selectedPhotoIds}
                    onToggle={toggleSelectedPhoto}
                    onOpen={setOpenedPhoto}
                />
            )}

            <AlertDialog open={removePhotosOpen} onOpenChange={setRemovePhotosOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Remove photos from this album?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {selectedPhotoIds.size} {selectedPhotoIds.size === 1 ? "photo will" : "photos will"} be removed from this album.
                            The photos will remain in your library.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={removePhotosMutation.isPending}>Cancel</AlertDialogCancel>
                        <Button
                            variant="destructive"
                            onClick={() => removePhotosMutation.mutate([...selectedPhotoIds])}
                            disabled={removePhotosMutation.isPending}
                        >
                            {removePhotosMutation.isPending ? "Removing..." : "Remove from album"}
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <Dialog
                open={addPhotosOpen}
                onOpenChange={(open) => {
                    setAddPhotosOpen(open);
                    if (!open) setPickerSelectedIds(new Set());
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
                            <PhotoGrid photos={availablePhotos} selectedIds={pickerSelectedIds} onToggle={togglePickerPhoto} />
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
                        <span className="text-sm text-muted-foreground">{pickerSelectedIds.size} selected</span>
                        <Button
                            onClick={() => addPhotosMutation.mutate([...pickerSelectedIds])}
                            disabled={pickerSelectedIds.size === 0 || addPhotosMutation.isPending}
                        >
                            {addPhotosMutation.isPending ? "Adding..." : `Add ${pickerSelectedIds.size || ""} photos`}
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
