let registration: Promise<void> | null = null;
let failedAttempts = 0;

/** Register the self-hosted custom element on first use; failed requests remain retryable. */
export function loadModelViewer(): Promise<void> {
  if (customElements.get("model-viewer")) return Promise.resolve();
  if (registration) return registration;

  registration = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.type = "module";
    // Browsers cache failed ES-module fetches by URL. A user retry needs a new
    // module-map key, while still requesting the same pinned local bundle.
    script.src = `/vendor/model-viewer-4.4.0.min.js${failedAttempts ? `?retry=${failedAttempts}` : ""}`;
    script.dataset.dishModelViewer = "true";
    let settled = false;
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      script.removeEventListener("error", handleError);
      if (error) {
        script.remove();
        failedAttempts += 1;
        registration = null;
        reject(error);
      } else {
        resolve();
      }
    };
    const handleError = () => finish(new Error("Unable to load model-viewer"));
    const timeout = window.setTimeout(() => finish(new Error("Model-viewer registration timed out")), 20_000);
    script.addEventListener("error", handleError);
    customElements.whenDefined("model-viewer").then(() => finish(), () => finish(new Error("Unable to register model-viewer")));
    document.head.append(script);
  });
  return registration;
}
