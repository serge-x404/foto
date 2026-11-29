"use client";

import { Check, ImageIcon } from "lucide-react";
import Image from "next/image";
import type { Photo } from "@/lib/api";
import { cn } from "@/lib/utils";

type PhotoGridProps = {
    photos: Photo[];
    selectedIds: Set<string>;
    onToggle?: (id: string) => void;
    onOpen?: (photo: Photo) => void;
};

export function PhotoGrid({ photos, selectedIds, onToggle, onOpen }: PhotoGridProps) {
    return (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {photos.map((photo) => {
                const selected = selectedIds.has(photo.id);

                return (
                    <div
                        key={photo.id}
                        className={cn(
                            "group relative aspect-square overflow-hidden rounded-xl bg-muted ring-offset-background transition-all",
                            selected ? "ring-2 ring-primary ring-offset-2" : "ring-1 ring-border/60 hover:ring-border",
                        )}
                    >
                        <button
                            type="button"
                            onClick={() => onOpen ? onOpen(photo) : onToggle?.(photo.id)}
                            className="absolute inset-0 size-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                            aria-label={onOpen ? `Open ${photo.fileName}` : `${selected ? "Deselect" : "Select"} ${photo.fileName}`}
                            aria-pressed={onOpen || !onToggle ? undefined : selected}
                        >
                            {photo.thumbnailUrl || photo.url ? (
                                <Image
                                    src={photo.thumbnailUrl || photo.url}
                                    alt={photo.fileName}
                                    fill
                                    sizes="(min-width: 1536px) 16vw, (min-width: 1280px) 20vw, (min-width: 768px) 25vw, 50vw"
                                    unoptimized
                                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                />
                            ) : (
                                <span className="flex size-full items-center justify-center text-muted-foreground">
                                    <ImageIcon className="size-6" />
                                </span>
                            )}
                            <span className={cn(
                                "pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10 transition-opacity",
                                selected ? "opacity-100" : "opacity-0 group-hover:opacity-100",
                            )} />
                            <span className="pointer-events-none absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate text-xs font-medium text-white opacity-0 drop-shadow group-hover:opacity-100">
                                {photo.fileName}
                            </span>
                        </button>
                        {onToggle && <button
                            type="button"
                            onClick={() => onToggle(photo.id)}
                            className={cn(
                                "absolute left-2 top-2 flex size-7 items-center justify-center rounded-full border shadow-sm transition-all focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                selected
                                    ? "border-primary bg-primary text-primary-foreground opacity-100"
                                    : "border-white/70 bg-black/20 text-transparent opacity-0 group-hover:opacity-100",
                            )}
                            aria-label={`${selected ? "Deselect" : "Select"} ${photo.fileName}`}
                            aria-pressed={selected}
                        >
                            <Check className="size-3.5" />
                        </button>}
                    </div>
                );
            })}
        </div>
    );
}
