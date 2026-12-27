"use client";

import * as React from "react";
import {
  AlertCircle,
  ExternalLink,
  ImageUp,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  MAX_PROFILE_PICTURE_BYTES,
  MAX_PROFILE_PICTURE_MB,
  PROFILE_PICTURE_TYPES,
} from "@/shared/constants";
import { Avatar } from "@/components/common/Avatar";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { CopyButton } from "@/components/common/CopyButton";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useOwnProfile } from "@/features/leaves/hooks/use-own-profile";
import { useRemoveProfilePicture } from "@/features/profile/hooks/use-remove-profile-picture";
import { useUploadProfilePicture } from "@/features/profile/hooks/use-upload-profile-picture";
import { ApiError } from "@/lib/api-client";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function validateSelectedFile(file: File): string | null {
  if (!(PROFILE_PICTURE_TYPES as readonly string[]).includes(file.type)) {
    return "Choose a JPEG, PNG, WebP or GIF image.";
  }
  if (file.size === 0) return "Choose a non-empty image file.";
  if (file.size > MAX_PROFILE_PICTURE_BYTES) {
    return `Image must be at most ${MAX_PROFILE_PICTURE_MB} MB.`;
  }
  return null;
}

const subscribeToOrigin = () => () => {};
const getClientOrigin = () => window.location.origin;
const getServerOrigin = () => "";

export function ProfilePictureCard() {
  const {
    data: profile,
    isPending,
    isError,
    refetch,
    isFetching,
  } = useOwnProfile();
  const uploadMutation = useUploadProfilePicture();
  const removeMutation = useRemoveProfilePicture();

  const inputRef = React.useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [removeOpen, setRemoveOpen] = React.useState(false);

  React.useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const origin = React.useSyncExternalStore(
    subscribeToOrigin,
    getClientOrigin,
    getServerOrigin,
  );
  const profilePictureUrl = profile?.profilePictureUrl ?? null;

  const clearSelection = React.useCallback(() => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      setPreviewUrl(null);
      setError(null);
      return;
    }

    const validationError = validateSelectedFile(file);
    if (validationError) {
      setError(validationError);
      setSelectedFile(null);
      setPreviewUrl(null);
      event.target.value = "";
      return;
    }

    setError(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setError(null);

    try {
      await uploadMutation.mutateAsync(selectedFile);
      clearSelection();
    } catch (uploadError) {
      if (uploadError instanceof ApiError) {
        const fields = uploadError.fieldErrors();
        if (fields.file) {
          setError(fields.file);
        } else {
          toast.error(uploadError.message);
        }
      } else {
        toast.error(
          uploadError instanceof Error
            ? uploadError.message
            : "Could not upload profile picture. Please try again.",
        );
      }
    }
  };

  const handleRemove = async () => {
    try {
      await removeMutation.mutateAsync();
      setRemoveOpen(false);
      clearSelection();
    } catch (removeError) {
      toast.error(
        removeError instanceof Error
          ? removeError.message
          : "Could not remove profile picture. Please try again.",
      );
    }
  };

  const displayUrl = previewUrl ?? profilePictureUrl;
  const fullPublicUrl = profilePictureUrl
    ? `${origin}${profilePictureUrl}`
    : null;

  return (
    <section className="rounded-card border border-border bg-surface p-5 sm:p-6 shadow-card">
      <header className="mb-5">
        <h2 className="eyebrow font-sans text-muted-foreground">
          <span className="font-mono">01</span>
          <span aria-hidden="true"> / </span>
          Profile picture
        </h2>
        <p className="caption mt-1.5 text-muted-foreground">
          Upload a picture that can be viewed publicly from your profile link.
        </p>
      </header>

      {isError ? (
        <div className="flex flex-col items-start gap-3 rounded-input border border-border bg-surface-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            We could not load your profile picture. Please try again.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void refetch()}
            loading={isFetching}
          >
            <RotateCcw
              className="size-4"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            Try again
          </Button>
        </div>
      ) : isPending || !profile ? (
        <div className="flex items-center gap-4">
          <Skeleton className="size-20 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-9 w-32" />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="flex flex-col items-center gap-2">
            <Avatar name={profile.name} size="xl" src={displayUrl} />
            <p className="caption text-muted-foreground">
              {selectedFile
                ? "Preview"
                : profile.profilePictureUrl
                  ? "Current picture"
                  : "No picture yet"}
            </p>
          </div>

          <div className="min-w-0 flex-1 space-y-4">
            <p className="text-sm text-muted-foreground">
              Choose a JPEG, PNG, WebP or GIF image up to{" "}
              {MAX_PROFILE_PICTURE_MB} MB. Your picture is viewable publicly
              once saved.
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={inputRef}
                id="profile-picture-input"
                type="file"
                accept={PROFILE_PICTURE_TYPES.join(",")}
                aria-label="Choose profile picture"
                onChange={handleFileChange}
                className="sr-only"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => inputRef.current?.click()}
                disabled={uploadMutation.isPending}
              >
                <ImageUp
                  className="size-4"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                Choose image
              </Button>

              {selectedFile ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void handleUpload()}
                    loading={uploadMutation.isPending}
                    loadingText="Saving"
                  >
                    Save picture
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={clearSelection}
                    disabled={uploadMutation.isPending}
                  >
                    Cancel
                  </Button>
                </>
              ) : null}
            </div>

            {selectedFile ? (
              <p className="caption text-muted-foreground">
                {selectedFile.name} · {formatBytes(selectedFile.size)}
              </p>
            ) : null}

            {error ? (
              <p
                role="alert"
                className="caption flex items-center gap-1.5 text-highlight-ink animate-slide-down"
              >
                <AlertCircle
                  className="size-4 shrink-0"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                {error}
              </p>
            ) : null}

            {profile.profilePictureUrl ? (
              <div className="space-y-3 rounded-input border border-border bg-background p-3.5">
                <div>
                  <p className="caption text-muted-foreground">
                    Public image link
                  </p>
                  <div className="mt-1.5 flex items-center gap-1">
                    <code className="min-w-0 flex-1 truncate font-mono text-xs text-foreground">
                      {fullPublicUrl || profile.profilePictureUrl}
                    </code>
                    <CopyButton
                      value={fullPublicUrl || profile.profilePictureUrl}
                      label="Copy public image link"
                    />
                    <a
                      href={profile.profilePictureUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Open public profile picture in a new tab"
                      className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <ExternalLink
                        className="size-4"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setRemoveOpen(true)}
                  disabled={
                    selectedFile !== null ||
                    uploadMutation.isPending ||
                    removeMutation.isPending
                  }
                >
                  <Trash2
                    className="size-4"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  Remove picture
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={removeOpen}
        onOpenChange={setRemoveOpen}
        title="Remove profile picture?"
        description="Your saved profile picture will be removed and its public link will stop working."
        confirmLabel="Remove picture"
        loading={removeMutation.isPending}
        onConfirm={() => void handleRemove()}
      />
    </section>
  );
}
