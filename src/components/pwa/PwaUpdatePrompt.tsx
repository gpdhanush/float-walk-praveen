import { useEffect, useRef, useState } from "react";
import { registerSW } from "virtual:pwa-register";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/sonner";

type UpdateServiceWorker = (reloadPage?: boolean) => Promise<void>;

export function PwaUpdatePrompt() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const updateServiceWorker = useRef<UpdateServiceWorker | null>(null);

  useEffect(() => {
    updateServiceWorker.current = registerSW({
      immediate: true,
      onNeedRefresh: () => setUpdateAvailable(true),
      onOfflineReady: () => {
        toast.success(
          "Offline launch is ready",
          "The app shell is cached. Account data still requires an internet connection.",
        );
      },
    });

    return () => {
      updateServiceWorker.current = null;
    };
  }, []);

  const applyUpdate = async () => {
    if (!updateServiceWorker.current) return;

    setIsUpdating(true);
    try {
      await updateServiceWorker.current(true);
      setUpdateAvailable(false);
    } catch (error) {
      console.error("Failed to apply PWA update:", error);
      toast.error("Update failed", "Please reload the app and try again.");
      setIsUpdating(false);
    }
  };

  return (
    <Dialog
      open={updateAvailable}
      onOpenChange={(open) => {
        if (!isUpdating) setUpdateAvailable(open);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update available</DialogTitle>
          <DialogDescription>
            A newer version of Float Walk is ready. Updating reloads the app.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isUpdating}
            onClick={() => setUpdateAvailable(false)}
          >
            Later
          </Button>
          <Button type="button" disabled={isUpdating} onClick={applyUpdate}>
            {isUpdating ? "Updating..." : "Update now"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
