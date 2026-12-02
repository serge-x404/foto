"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Sparkles } from "lucide-react";
import Image from "next/image";
import { toast } from "sonner";

import { api, type AiTransformRequest, type AiTransformType, type Photo } from "@/lib/api";
import { photoKeys } from "@/lib/query-keys";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const transforms: { type: AiTransformType; label: string; description: string }[] = [
    { type: "REMOVE_BACKGROUND", label: "Remove background", description: "Isolate the subject" },
    { type: "BACKGROUND_AND_SHADOW", label: "Background + shadow", description: "Cut out and add depth" },
    { type: "CHANGE_BACKGROUND", label: "Change background", description: "Describe a new backdrop" },
    { type: "GENERATIVE_FILL", label: "Generative fill", description: "Expand the image canvas" },
    { type: "SMART_CROP", label: "Smart crop", description: "Crop around the subject" },
    { type: "OBJECT_CROP", label: "Object crop", description: "Focus on a specific object" },
    { type: "RETOUCH", label: "Retouch", description: "Polish the photo" },
    { type: "UPSCALE", label: "Upscale", description: "Increase image resolution" },
    { type: "AI_EDIT", label: "AI edit", description: "Edit with a text prompt" },
];

type PhotoViewerProps = {
    photo: Photo | null;
    onClose: () => void;
    onApplied: (photo: Photo) => void;
};

function getTransformRequest(
    type: AiTransformType,
    prompt: string,
    width: string,
    height: string,
    focusObject: string,
): AiTransformRequest | null {
    const request: AiTransformRequest = { type };

    if (type === "CHANGE_BACKGROUND" || type === "AI_EDIT") {
        if (!prompt.trim()) return null;
        request.prompt = prompt.trim();
    } else if (type === "GENERATIVE_FILL" || type === "SMART_CROP") {
        const parsedWidth = Number(width);
        const parsedHeight = Number(height);
        if (!Number.isInteger(parsedWidth) || !Number.isInteger(parsedHeight)
            || parsedWidth < 64 || parsedWidth > 4096
            || parsedHeight < 64 || parsedHeight > 4096) return null;
        request.width = parsedWidth;
        request.height = parsedHeight;
        if (type === "GENERATIVE_FILL" && prompt.trim()) request.prompt = prompt.trim();
    } else if (type === "OBJECT_CROP") {
        if (!focusObject.trim()) return null;
        request.focusObject = focusObject.trim();
    }

    return request;
}

export function PhotoViewer({ photo, onClose, onApplied }: PhotoViewerProps) {
    const queryClient = useQueryClient();
    const [selectedType, setSelectedType] = useState<AiTransformType>("REMOVE_BACKGROUND");
    const [prompt, setPrompt] = useState("");
    const [width, setWidth] = useState("1024");
    const [height, setHeight] = useState("1024");
    const [focusObject, setFocusObject] = useState("");

    const previewMutation = useMutation({
        mutationFn: (request: AiTransformRequest) => api.previewAiTransform(photo!.id, request),
        onError: (error) => toast.error(error instanceof Error ? error.message : "Could not create preview"),
    });
    const applyMutation = useMutation({
        mutationFn: (request: AiTransformRequest) => api.applyAiTransform(photo!.id, request),
        onSuccess: (editedPhoto) => {
            toast.success("Edited copy saved to your library");
            queryClient.invalidateQueries({ queryKey: photoKeys.all });
            queryClient.invalidateQueries({ queryKey: ["storage"] });
            onApplied(editedPhoto);
        },
        onError: (error) => toast.error(error instanceof Error ? error.message : "Could not apply edit"),
    });

    const request = getTransformRequest(selectedType, prompt, width, height, focusObject);
    const previewUrl = previewMutation.data?.previewUrl;
    const selectedTransform = transforms.find((transform) => transform.type === selectedType)!;

    return (
        <Dialog open={!!photo} onOpenChange={(open) => { if (!open) onClose(); }}>
            <DialogContent className="flex h-auto max-h-[90dvh] w-[calc(100vw-2rem)] max-w-[1150px] flex-col overflow-y-auto p-0 sm:max-w-[1150px] lg:aspect-[16/10] lg:overflow-hidden">
                {photo && (
                    <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_400px]">
                        <div className="flex min-h-0 min-w-0 flex-col gap-4 bg-muted/40 p-4 sm:p-6">
                            <DialogHeader className="shrink-0 pr-8">
                                <DialogTitle className="truncate">{photo.fileName}</DialogTitle>
                                <DialogDescription>
                                    {photo.width && photo.height ? `${photo.width} × ${photo.height}` : photo.mimeType}
                                    {photo.sizeBytes ? ` · ${(photo.sizeBytes / 1024 / 1024).toFixed(1)} MB` : ""}
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
                                <section className="flex min-w-0 flex-col gap-2">
                                    <h3 className="text-xs font-medium text-muted-foreground">Original</h3>
                                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border bg-black/10 dark:bg-black/30">
                                        <Image
                                            src={photo.url}
                                            alt={`Original: ${photo.fileName}`}
                                            fill
                                            sizes="(min-width: 768px) 35vw, 90vw"
                                            unoptimized
                                            className="object-contain"
                                        />
                                    </div>
                                </section>
                                <section className="flex min-w-0 flex-col gap-2">
                                    <h3 className="text-xs font-medium text-muted-foreground">AI preview</h3>
                                    <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border bg-black/10 dark:bg-black/30">
                                        {previewUrl ? (
                                            <Image
                                                src={previewUrl}
                                                alt={`AI preview: ${photo.fileName}`}
                                                fill
                                                sizes="(min-width: 768px) 35vw, 90vw"
                                                unoptimized
                                                className="object-contain"
                                            />
                                        ) : (
                                            <div className="max-w-48 px-4 text-center">
                                                <Sparkles className="mx-auto mb-2 size-5 text-muted-foreground" />
                                                <p className="text-xs text-muted-foreground">
                                                    Choose an AI tool and select Preview to see the result here.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </section>
                            </div>
                        </div>

                        <div className="min-h-0 space-y-5 overflow-y-auto border-t p-4 sm:p-6 lg:border-l lg:border-t-0">
                            <div>
                                <div className="mb-2 flex items-center gap-2">
                                    <Sparkles className="size-4 text-primary" />
                                    <h2 className="font-heading text-sm font-semibold">AI photo tools</h2>
                                </div>
                                <p className="mb-3 text-xs text-muted-foreground">Choose an edit to preview or save as a new photo.</p>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                    {transforms.map((transform) => (
                                        <button
                                            key={transform.type}
                                            type="button"
                                            onClick={() => {
                                                setSelectedType(transform.type);
                                                previewMutation.reset();
                                            }}
                                            aria-pressed={selectedType === transform.type}
                                            className={cn(
                                                "min-h-16 rounded-lg border px-2 py-2 text-left transition-colors hover:bg-accent/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                                selectedType === transform.type
                                                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                                                    : "border-border bg-card",
                                            )}
                                        >
                                            <span className="block text-xs font-medium leading-tight">{transform.label}</span>
                                            <span className="mt-1 block text-[10px] leading-tight text-muted-foreground">{transform.description}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {(selectedType === "CHANGE_BACKGROUND" || selectedType === "AI_EDIT"
                                || selectedType === "GENERATIVE_FILL") && (
                                <div className="space-y-2">
                                    <Label htmlFor="ai-prompt">
                                        {selectedType === "GENERATIVE_FILL" ? "Fill prompt (optional)" : "Describe the change"}
                                    </Label>
                                    <Textarea
                                        id="ai-prompt"
                                        value={prompt}
                                        onChange={(event) => {
                                            setPrompt(event.target.value);
                                            previewMutation.reset();
                                        }}
                                        placeholder={selectedType === "CHANGE_BACKGROUND"
                                            ? "A sunlit garden with soft green foliage"
                                            : selectedType === "GENERATIVE_FILL"
                                                ? "Continue the scene naturally"
                                                : "Describe how you want to edit the photo"}
                                        className="min-h-20"
                                    />
                                </div>
                            )}

                            {(selectedType === "GENERATIVE_FILL" || selectedType === "SMART_CROP") && (
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-2">
                                        <Label htmlFor="ai-width">Width (64–4096)</Label>
                                        <Input id="ai-width" type="number" min={64} max={4096} value={width} onChange={(event) => { setWidth(event.target.value); previewMutation.reset(); }} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="ai-height">Height (64–4096)</Label>
                                        <Input id="ai-height" type="number" min={64} max={4096} value={height} onChange={(event) => { setHeight(event.target.value); previewMutation.reset(); }} />
                                    </div>
                                </div>
                            )}

                            {selectedType === "OBJECT_CROP" && (
                                <div className="space-y-2">
                                    <Label htmlFor="focus-object">Object to focus on</Label>
                                    <Input id="focus-object" value={focusObject} onChange={(event) => { setFocusObject(event.target.value); previewMutation.reset(); }} placeholder="person, dog, car..." />
                                </div>
                            )}

                            <div className="rounded-lg bg-muted/60 p-3">
                                <p className="text-sm font-medium">{selectedTransform.label}</p>
                                <p className="mt-1 text-xs text-muted-foreground">{selectedTransform.description}</p>
                                {(selectedType === "CHANGE_BACKGROUND" || selectedType === "AI_EDIT") && !prompt.trim() && (
                                    <p className="mt-2 text-xs text-destructive">Enter a prompt to continue.</p>
                                )}
                                {(selectedType === "GENERATIVE_FILL" || selectedType === "SMART_CROP") && !request && (
                                    <p className="mt-2 text-xs text-destructive">Set width and height between 64 and 4096 pixels.</p>
                                )}
                                {selectedType === "OBJECT_CROP" && !focusObject.trim() && (
                                    <p className="mt-2 text-xs text-destructive">Enter an object to focus on.</p>
                                )}
                            </div>

                            <div className="flex flex-wrap justify-end gap-2">
                                <Button
                                    variant="outline"
                                    onClick={() => request && previewMutation.mutate(request)}
                                    disabled={!request || previewMutation.isPending || applyMutation.isPending}
                                >
                                    {previewMutation.isPending && <LoaderCircle className="animate-spin" />}
                                    Preview
                                </Button>
                                <Button
                                    onClick={() => request && applyMutation.mutate(request)}
                                    disabled={!request || applyMutation.isPending || previewMutation.isPending}
                                >
                                    {applyMutation.isPending && <LoaderCircle className="animate-spin" />}
                                    Save edited copy
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
