export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page didn't load — Satellite</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#0d1220" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600&display=swap" />
    <style>
      :root { color-scheme: dark; }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        padding: 1.5rem;
        color: #e0e0e0;
        font: 15px/1.5 "IBM Plex Sans", ui-sans-serif, system-ui, sans-serif;
        background:
          radial-gradient(ellipse 120% 70% at 50% -20%, rgba(70, 110, 220, 0.45), transparent 52%),
          radial-gradient(ellipse 50% 40% at 0% 40%, rgba(90, 70, 200, 0.22), transparent 70%),
          radial-gradient(ellipse 46% 36% at 100% 70%, rgba(50, 140, 200, 0.18), transparent 70%),
          #0d1220;
      }
      .stars {
        position: fixed;
        inset: 0;
        pointer-events: none;
        opacity: 0.9;
        background-image:
          radial-gradient(1.2px 1.2px at 18px 24px, white, transparent 60%),
          radial-gradient(1px 1px at 62px 88px, rgba(190, 210, 255, 0.8), transparent 60%),
          radial-gradient(1.6px 1.6px at 110px 36px, rgba(170, 220, 255, 0.95), transparent 60%),
          radial-gradient(1px 1px at 148px 120px, white, transparent 60%);
        background-size: 220px 180px, 260px 210px, 300px 240px, 180px 200px;
      }
      .card { position: relative; z-index: 1; max-width: 28rem; width: 100%; text-align: center; }
      .logo { display: block; height: 2.75rem; width: auto; margin: 0 auto 2rem; }
      h1 {
        font-family: Newsreader, ui-serif, Georgia, serif;
        font-size: 1.875rem;
        font-weight: 500;
        letter-spacing: -0.02em;
        margin: 0 0 0.75rem;
      }
      p { color: #a3a3a3; margin: 0 0 1.75rem; }
      .actions { display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap; }
      a, button {
        padding: 0.5rem 1rem;
        border-radius: 0.375rem;
        font: inherit;
        font-weight: 500;
        cursor: pointer;
        text-decoration: none;
        border: 1px solid transparent;
      }
      .primary { background: #3d6fd8; color: #fafafa; }
      .secondary { background: transparent; color: #e0e0e0; border-color: #3f3f46; }
    </style>
  </head>
  <body>
    <div class="stars" aria-hidden="true"></div>
    <div class="card">
      <a href="/" aria-label="Satellite">
        <img class="logo" src="/logo.svg" alt="Satellite" />
      </a>
      <h1>This page didn't load</h1>
      <p>Something went wrong on our end. You can try refreshing or head back home.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Try again</button>
        <a class="secondary" href="/">Go home</a>
      </div>
    </div>
  </body>
</html>`;
}
