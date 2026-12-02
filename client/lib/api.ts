import { useAuthStore } from "@/store/auth-store";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api";

export type User = {
    id: string;
    email: string;
    displayName: string;
};

export type AuthResponse = {
    accessToken: string;
    refreshToken: string;
    user: User;
};

export type PhotoStatus = "ACTIVE" | "ARCHIVE" | "TRASH";

export type Photo = {
    id: string;
    imageKitField: string;
    fileName: string;
    url: string;
    thumbnailUrl: string;
    mimeType: string;
    sizeBytes: number;
    width: number | null;
    height: number | null;
    status: PhotoStatus;
    createdAt: string;
    deletedAt: string | null;
    parentPhotoId: string | null;
    aiTransformType: string | null;
};

export type PageResponse<T> = {
    content: T[];
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
    last: boolean;
};

export type Album = {
    id: string;
    title: string;
    coverPhotoId: string | null;
    coverThumbnailUrl: string | null;
    photoCount: number;
    createdAt: string;
    updatedAt: string;
};

export type StorageUsage = {
    libraryUsedBytes: number;
    libraryPhotoCount: number;
    imageKitBandwidthBytes: number | null;
    imagekitStorageBytes: number | null;
};

export type AiTransformType =
    | "REMOVE_BACKGROUND"
    | "BACKGROUND_AND_SHADOW"
    | "CHANGE_BACKGROUND"
    | "GENERATIVE_FILL"
    | "SMART_CROP"
    | "OBJECT_CROP"
    | "RETOUCH"
    | "UPSCALE"
    | "AI_EDIT";

export type AiTransformRequest = {
    type: AiTransformType;
    prompt?: string;
    width?: number;
    height?: number;
    focusObject?: string;
};

export type AiTransformPreview = {
    previewUrl: string;
    type: AiTransformType;
    transformChain: string;
};

let refreshInFlight: Promise<AuthResponse> | null = null;

function refreshSession() {
    if (!refreshInFlight) {
        const refreshToken = useAuthStore.getState().refreshToken;
        if (!refreshToken) {
            return Promise.reject(new Error("Your session has expired. Please sign in again."));
        }

        refreshInFlight = request<AuthResponse>(
            "/auth/refresh",
            { method: "POST", body: JSON.stringify({ refreshToken }) },
            false,
        )
            .then((authResponse) => {
                useAuthStore.getState().setAuth(authResponse);
                return authResponse;
            })
            .finally(() => {
                refreshInFlight = null;
            });
    }

    return refreshInFlight;
}

async function request<T>(
    path: string,
    options: RequestInit = {},
    auth = true,
    retryAfterRefresh = true,
    ): Promise<T> {
        const headers = new Headers(options.headers);
        const accessToken = auth ? useAuthStore.getState().accessToken : null;

        if(!(options.body instanceof FormData)) {
            headers.set("Content-Type", "application/json");
        }

        if(accessToken) {
            headers.set("Authorization", `Bearer ${accessToken}`);
        }

        const response = await fetch(`${API_URL}${path}`, {...options, headers});

        if (auth && retryAfterRefresh && (response.status === 401 || response.status === 403)) {
            const latestAccessToken = useAuthStore.getState().accessToken;
            if (!latestAccessToken || latestAccessToken === accessToken) {
                try {
                    await refreshSession();
                } catch (error) {
                    useAuthStore.getState().clearAuth();
                    throw new Error("Your session has expired. Please sign in again.", { cause: error });
                }
            }

            return request<T>(path, options, auth, false);
        }

        if(!response.ok) {
            let message = "Request failed";
            try {
                const body = await response.json();
                if(body?.message) message = body.message;
            } catch {

            }
            throw new Error(message);
        }

        if(response.status === 204) {
            return  undefined as T;
        }

        return response.json();
}


export const api = {
    register: (body: {email:string; password: string; displayName: string}) => 
        request<AuthResponse>("/auth/register", {method: "POST", body: JSON.stringify(body)}, false),

    login: (body: {email: string, password: string}) =>
        request<AuthResponse>("/auth/login", {method: "POST", body: JSON.stringify(body)}, false),

    logout: () => {
        const refreshToken = useAuthStore.getState().refreshToken;
        return request<void>(
            "/auth/logout",
            {method: "POST", body: JSON.stringify({refreshToken})},
            false,
        );
    },

    me: () => request<User>("/auth/me"),

    listPhotos: (status: PhotoStatus = "ACTIVE", page = 0, size = 24) =>
        request<PageResponse<Photo>>(`/photos?status=${status}&page=${page}&size=${size}`),

    uploadPhoto: (file: File) => {
        const formData = new FormData();
        formData.append("file", file);
        return request<Photo>("/photos/upload", { method: "POST", body: formData });
    },

    archivePhotos: (photoIds: string[]) =>
        request<void>("/photos/archive", { method: "POST", body: JSON.stringify({ photoIds }) }),

    trashPhotos: (photoIds: string[]) =>
        request<void>("/photos/trash", { method: "POST", body: JSON.stringify({ photoIds }) }),

    restorePhotos: (photoIds: string[]) =>
        request<void>("/photos/restore", { method: "POST", body: JSON.stringify({ photoIds }) }),

    permanentlyDeletePhotos: (photoIds: string[]) =>
        request<void>("/photos/delete-permanent", { method: "POST", body: JSON.stringify({ photoIds }) }),

    listAlbums: () => request<Album[]>("/albums"),

    getAlbum: (id: string) => request<Album>(`/albums/${id}`),

    createAlbum: (title: string) =>
        request<Album>("/albums", { method: "POST", body: JSON.stringify({ title }) }),

    updateAlbum: (id: string, title: string) =>
        request<Album>(`/albums/${id}`, { method: "POST", body: JSON.stringify({ title }) }),

    deleteAlbum: (id: string) =>
        request<void>(`/albums/${id}`, { method: "DELETE" }),

    getAlbumPhotos: (id: string, page = 0, size = 24) =>
        request<PageResponse<Photo>>(`/albums/${id}/photos?page=${page}&size=${size}`),

    addPhotosToAlbum: (id: string, photoIds: string[]) =>
        request<void>(`/albums/${id}/photos`, { method: "POST", body: JSON.stringify({ photoIds }) }),

    removePhotoFromAlbum: (albumId: string, photoId: string) =>
        request<void>(`/albums/${albumId}/photos/${photoId}`, { method: "DELETE" }),

    previewAiTransform: (photoId: string, body: AiTransformRequest) =>
        request<AiTransformPreview>(`/photos/${photoId}/ai/preview`, {
            method: "POST",
            body: JSON.stringify(body),
        }),

    applyAiTransform: (photoId: string, body: AiTransformRequest) =>
        request<Photo>(`/photos/${photoId}/ai/apply`, {
            method: "POST",
            body: JSON.stringify(body),
        }),

    getStorage: () => request<StorageUsage>("/library/storage"),
}