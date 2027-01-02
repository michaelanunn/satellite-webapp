/** Load Plaid Link and open it so a person can connect Capital One, Bank of America, and other cards. */

interface PlaidHandler {
  open: () => void;
  destroy: () => void;
}

interface PlaidStatic {
  create: (options: {
    token: string;
    onSuccess: (publicToken: string) => void;
    onExit: (error: { display_message?: string; error_message?: string } | null) => void;
  }) => PlaidHandler;
}

declare global {
  interface Window {
    Plaid?: PlaidStatic;
  }
}

function loadPlaid(): Promise<void> {
  if (window.Plaid) return Promise.resolve();
  const existing = document.querySelector<HTMLScriptElement>(
    'script[src="https://cdn.plaid.com/link/v2/stable/link-initialize.js"]',
  );
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Could not load Link.")), {
        once: true,
      });
    });
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.plaid.com/link/v2/stable/link-initialize.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      // Drop the dead tag so the next click tries again.
      script.remove();
      reject(new Error("Could not load Link."));
    };
    document.head.appendChild(script);
  });
}

export async function openPlaidLink(linkToken: string): Promise<string> {
  await loadPlaid();
  if (!window.Plaid) throw new Error("Link did not load.");
  return new Promise((resolve, reject) => {
    const handler = window.Plaid!.create({
      token: linkToken,
      onSuccess: (publicToken) => {
        handler.destroy();
        resolve(publicToken);
      },
      onExit: (error) => {
        handler.destroy();
        if (error?.display_message || error?.error_message) {
          reject(new Error(error.display_message || error.error_message));
          return;
        }
        reject(new Error("Link closed before an account was connected."));
      },
    });
    handler.open();
  });
}
