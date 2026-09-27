import { invoke } from "@tauri-apps/api/core";

// Notify the Rust polling loop that the cursor is over an interactive element.
// Called on pointerenter/pointerleave of any .interactive element.
export function setInteractive(state: boolean) {
  invoke("set_interactive", { state }).catch(() => {
    // Ignore during hot-reload when the Rust side isn't ready yet
  });
}
