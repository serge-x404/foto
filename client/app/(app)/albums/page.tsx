"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderOpen, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { albumKeys } from "@/lib/query-keys";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

export default function AlbumsPage() {
    const queryClient = useQueryClient();
    const [createOpen, setCreateOpen] = useState(false);
    const [title, setTitle] = useState("");

    const albumsQuery = useQuery({
        queryKey: albumKeys.all,
        queryFn: api.listAlbums,
    });

    const createMutation = useMutation({
        mutationFn: (name: string) => api.createAlbum(name),
        onSuccess: () => {
            toast.success("Album created");
            setTitle("");
            setCreateOpen(false);
            queryClient.invalidateQueries({ queryKey: albumKeys.all });
        },
        onError: (error) => toast.error(error instanceof Error ? error.message : "Couldn&apos;t create album"),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: string) => api.deleteAlbum(id),
        onSuccess: () => {
            toast.success("Album deleted");
            queryClient.invalidateQueries({ queryKey: albumKeys.all });
        },
    });

    const albums = albumsQuery.data ?? [];

    return (
        <div className="mx-auto w-full max-w-[1600px] space-y-6">
            <div className="flex items-end justify-between gap-4">
                <div>
                    <h1 className="font-heading text-2xl font-semibold tracking-tight">Albums</h1>
                    <p className="mt-1 text-sm text-muted-foreground">Collections for the moments that belong together.</p>
                </div>
                <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                    <DialogTrigger render={<Button />}>
                        <Plus /> New album
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Create album</DialogTitle>
                            <DialogDescription>Give this collection a name.</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-2">
                            <Label htmlFor="album-title">Album name</Label>
                            <Input
                                id="album-title"
                                value={title}
                                onChange={(event) => setTitle(event.target.value)}
                                placeholder="Summer 2026"
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" && title.trim()) createMutation.mutate(title.trim());
                                }}
                            />
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
                            <Button
                                onClick={() => createMutation.mutate(title.trim())}
                                disabled={!title.trim() || createMutation.isPending}
                            >
                                {createMutation.isPending ? "Creating..." : "Create album"}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            {albumsQuery.isLoading ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {Array.from({ length: 8 }).map((_, index) => (
                        <Card key={index} size="sm"><Skeleton className="aspect-[4/3] rounded-t-xl" /><CardHeader><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-1/3" /></CardHeader></Card>
                    ))}
                </div>
            ) : albumsQuery.isError ? (
                <Empty className="min-h-[420px] border"><EmptyHeader><EmptyMedia variant="icon"><FolderOpen /></EmptyMedia><EmptyTitle>Couldn&apos;t load albums</EmptyTitle><EmptyDescription>Check the server connection and try again.</EmptyDescription></EmptyHeader><EmptyContent><Button variant="outline" onClick={() => albumsQuery.refetch()}>Try again</Button></EmptyContent></Empty>
            ) : albums.length === 0 ? (
                <Empty className="min-h-[420px] border">
                    <EmptyHeader><EmptyMedia variant="icon"><FolderOpen /></EmptyMedia><EmptyTitle>No albums yet</EmptyTitle><EmptyDescription>Create an album and add your favorite photos.</EmptyDescription></EmptyHeader>
                    <EmptyContent><Button onClick={() => setCreateOpen(true)}><Plus /> Create album</Button></EmptyContent>
                </Empty>
            ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {albums.map((album) => (
                        <Card key={album.id} size="sm" className="group overflow-hidden transition-shadow hover:shadow-md">
                            <Link href={`/albums/${album.id}`} className="block">
                                <div className="aspect-[4/3] overflow-hidden bg-muted">
                                    {album.coverThumbnailUrl ? (
                                        <img src={album.coverThumbnailUrl} alt="" className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
                                    ) : (
                                        <div className="flex size-full items-center justify-center text-muted-foreground">
                                            <FolderOpen className="size-8" />
                                        </div>
                                    )}
                                </div>
                            </Link>
                            <CardHeader>
                                <CardTitle>
                                    <Link href={`/albums/${album.id}`} className="hover:underline">{album.title}</Link>
                                </CardTitle>
                                <CardDescription>{album.photoCount} {album.photoCount === 1 ? "photo" : "photos"}</CardDescription>
                                <CardAction>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${album.title}`} />}>
                                            <MoreHorizontal />
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem variant="destructive" onClick={() => deleteMutation.mutate(album.id)}>
                                                <Trash2 /> Delete album
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </CardAction>
                            </CardHeader>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}