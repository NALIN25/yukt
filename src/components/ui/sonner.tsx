import { Toaster as Sonner } from "sonner";

export const Toaster = () => (
  <Sonner
    position="top-center"
    toastOptions={{
      classNames: {
        toast: "!bg-popover !text-popover-foreground !border-border !font-body",
        description: "!text-muted-foreground",
      },
    }}
  />
);
