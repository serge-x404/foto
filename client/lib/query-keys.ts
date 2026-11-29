
export const authKeys = {
    all: ["auth"] as const,
    me: () => [...authKeys.all, "me"] as const,
};

export const photoKeys = {
    all: ["photos"] as const,
    status: (status: "ACTIVE" | "ARCHIVE" | "TRASH") =>
        [...photoKeys.all, status] as const,
};

export const albumKeys = {
    all: ["albums"] as const,
};