"use client";

import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Archive, CloudUpload, FolderPlus, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { api, type Album, type Photo } from "@/lib/api";
import { albumKeys, photoKeys } from "@/lib/query-keys";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from "@/components/ui/empty";
import { PhotoGrid } from "@/components/library/photo-grid";
import { PhotoViewer } from "@/components/library/photo-viewer";

function formatBytes(bytes: number) {
    if (!bytes) return "0 B";
    const units = ["B", "KB", "MB", "GB", "TB"];
    const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export default function PhotosPage() {
    const queryClient = useQueryClient();
    const inputRef = useRef<HTMLInputElement>(null);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [openedPhoto, setOpenedPhoto] = useState<Photo | null>(null);
    const [addToAlbumOpen, setAddToAlbumOpen] = useState(false);

    const photosQuery = useQuery({
        queryKey: photoKeys.status("ACTIVE"),
        queryFn: () => api.listPhotos("ACTIVE"),
    });
    const storageQuery = useQuery({
        queryKey: ["storage"],
        queryFn: api.getStorage,
    });
    const albumsQuery = useQuery({
        queryKey: albumKeys.all,
        queryFn: api.listAlbums,
        enabled: addToAlbumOpen,
    });

    const uploadMutation = useMutation({
        mutationFn: (file: File) => api.uploadPhoto(file),
        onSuccess: () => {
            toast.success("Photo uploaded");
            queryClient.invalidateQueries({ queryKey: photoKeys.status("ACTIVE") });
            queryClient.invalidateQueries({ queryKey: ["storage"] });
        },
        onError: (error) => toast.error(error instanceof Error ? error.message : "Upload failed"),
    });

    const archiveMutation = useMutation({
        mutationFn: (ids: string[]) => api.archivePhotos(ids),
        onSuccess: () => {
            toast.success("Photos archived");
            setSelectedIds(new Set());
            queryClient.invalidateQueries({ queryKey: photoKeys.all });
        },
    });

    const trashMutation = useMutation({
        mutationFn: (ids: string[]) => api.trashPhotos(ids),
        onSuccess: () => {
            toast.success("Photos moved to trash");
            setSelectedIds(new Set());
            queryClient.invalidateQueries({ queryKey: photoKeys.all });
        },
    });

    const addToAlbumMutation = useMutation({
        mutationFn: ({ album, photoIds }: { album: Album; photoIds: string[] }) =>
            api.addPhotosToAlbum(album.id, photoIds),
        onSuccess: (_, { album }) => {
            toast.success(`Photos added to ${album.title}`);
            setSelectedIds(new Set());
            setAddToAlbumOpen(false);
            queryClient.invalidateQueries({ queryKey: albumKeys.all });
        },
        onError: (error) => toast.error(error instanceof Error ? error.message : "Could not add photos to album"),
    });

    const togglePhoto = (id: string) => {
        setSelectedIds((current) => {
            const next = new Set(current);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const photos = photosQuery.data?.content ?? [];
    const selectedCount = selectedIds.size;

    return (
        <div className="mx-auto w-full max-w-[1600px] space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="font-heading text-2xl font-semibold tracking-tight">Photos</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {photosQuery.data ? `${photosQuery.data.totalElements} photos in your library` : "Your photo library"}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    {storageQuery.data && (
                        <div className="mr-1 hidden text-right sm:block">
                            <p className="text-xs font-medium">{formatBytes(storageQuery.data.libraryUsedBytes)} used</p>
                            <p className="text-xs text-muted-foreground">{storageQuery.data.libraryPhotoCount} photos</p>
                        </div>
                    )}
                    <input
                        ref={inputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(event) => {
                            const files = Array.from(event.target.files ?? []);
                            files.forEach((file) => uploadMutation.mutate(file));
                            event.target.value = "";
                        }}
                    />
                    <Button onClick={() => inputRef.current?.click()} disabled={uploadMutation.isPending}>
                        <CloudUpload className="size-4" />
                        {uploadMutation.isPending ? "Uploading..." : "Upload"}
                    </Button>
                </div>
            </div>

            {selectedCount > 0 && (
                <div className="sticky top-[65px] z-10 flex items-center gap-2 rounded-xl border border-border bg-popover/95 p-2 shadow-sm backdrop-blur md:top-4">
                    <Button variant="ghost" size="icon-sm" onClick={() => setSelectedIds(new Set())} aria-label="Clear selection">
                        <X className="size-4" />
                    </Button>
                    <span className="mr-auto text-sm font-medium">{selectedCount} selected</span>
                    <Button variant="outline" size="sm" onClick={() => setAddToAlbumOpen(true)}>
                        <FolderPlus className="size-4" /> Add to album
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => archiveMutation.mutate([...selectedIds])} disabled={archiveMutation.isPending}>
                        <Archive className="size-4" /> Archive
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => trashMutation.mutate([...selectedIds])} disabled={trashMutation.isPending}>
                        <Trash2 className="size-4" /> Trash
                    </Button>
                </div>
            )}

            {photosQuery.isLoading ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                    {Array.from({ length: 12 }).map((_, index) => (
                        <Skeleton key={index} className="aspect-square rounded-xl" />
                    ))}
                </div>
            ) : photosQuery.isError ? (
                <Empty className="min-h-[420px] border">
                    <EmptyHeader>
                        <EmptyMedia variant="icon"><CloudUpload /></EmptyMedia>
                        <EmptyTitle>Couldn&apos;t load photos</EmptyTitle>
                        <EmptyDescription>Check that the server is running and try again.</EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                        <Button variant="outline" onClick={() => photosQuery.refetch()}>Try again</Button>
                    </EmptyContent>
                </Empty>
            ) : photos.length === 0 ? (
                <Empty className="min-h-[420px] border">
                    <EmptyHeader>
                        <EmptyMedia variant="icon"><CloudUpload /></EmptyMedia>
                        <EmptyTitle>No photos yet</EmptyTitle>
                        <EmptyDescription>Upload your first photo to start building your library.</EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                        <Button onClick={() => inputRef.current?.click()}><CloudUpload /> Upload photos</Button>
                    </EmptyContent>
                </Empty>
            ) : (
                <PhotoGrid
                    photos={photos}
                    selectedIds={selectedIds}
                    onToggle={togglePhoto}
                    onOpen={setOpenedPhoto}
                />
            )}

            <Dialog open={addToAlbumOpen} onOpenChange={setAddToAlbumOpen}>
                <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Add {selectedCount} {selectedCount === 1 ? "photo" : "photos"} to an album</DialogTitle>
                        <DialogDescription>Choose an album for the selected photos.</DialogDescription>
                    </DialogHeader>
                    {albumsQuery.isLoading ? (
                        <div className="space-y-2">
                            {Array.from({ length: 3 }).map((_, index) => (
                                <Skeleton key={index} className="h-14 w-full rounded-lg" />
                            ))}
                        </div>
                    ) : albumsQuery.isError ? (
                        <div className="space-y-3 rounded-lg border p-4 text-sm">
                            <p className="text-muted-foreground">Couldn&apos;t load your albums.</p>
                            <Button variant="outline" size="sm" onClick={() => albumsQuery.refetch()}>Try again</Button>
                        </div>
                    ) : albumsQuery.data?.length ? (
                        <div className="space-y-2">
                            {albumsQuery.data.map((album) => (
                                <div key={album.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium">{album.title}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {album.photoCount} {album.photoCount === 1 ? "photo" : "photos"}
                                        </p>
                                    </div>
                                    <Button
                                        size="sm"
                                        onClick={() => addToAlbumMutation.mutate({ album, photoIds: [...selectedIds] })}
                                        disabled={addToAlbumMutation.isPending}
                                    >
                                        Add
                                    </Button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="rounded-lg border border-dashed p-6 text-center">
                            <p className="text-sm font-medium">You don&apos;t have any albums yet.</p>
                            <p className="mt-1 text-sm text-muted-foreground">Create an album before adding these photos.</p>
                            <Button className="mt-4" variant="outline" render={<Link href="/albums" />}>
                                <FolderPlus className="size-4" /> Create album
                            </Button>
                        </div>
                    )}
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