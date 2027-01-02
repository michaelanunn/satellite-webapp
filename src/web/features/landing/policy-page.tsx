import { Link } from "@tanstack/react-router";
import { BrandMark } from "@/components/shared/brand";

export function PolicyPage({ kind }: { kind: "privacy" | "terms" }) {
  const privacy = kind === "privacy";
  const title = privacy ? "Privacy Policy" : "Terms and Conditions";

  return (
    <main className="min-h-dvh bg-[#010101] text-white">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-5 sm:px-8">
          <Link to="/" aria-label="Satellite home"><BrandMark className="h-7 w-auto" /></Link>
          <Link to="/" className="text-sm text-white/60 hover:text-white">Back to Satellite</Link>
        </div>
      </header>
      <article className="mx-auto max-w-4xl px-5 py-16 sm:px-8 sm:py-24">
        <p className="text-xs tracking-[0.2em] text-white/45 uppercase">Satellite · Draft</p>
        <h1 className="mt-4 text-4xl tracking-tight sm:text-6xl">{title}</h1>
        <p className="mt-4 text-sm text-white/45">Effective date: January 1, 2027</p>
        <div className="mt-12 max-w-2xl space-y-8 text-base leading-8 text-white/70">
          <p>This is a starter draft for Satellite and will be updated with the final policy details.</p>
          {privacy ? (
            <>
              <section><h2 className="text-xl text-white">Information we handle</h2><p className="mt-2">Satellite stores the account information and content you choose to add, such as profile details, people, notes, projects, and settings. We use this information to provide and maintain the service.</p></section>
              <section><h2 className="text-xl text-white">Storage and retention</h2><p className="mt-2">Account data is retained while your account is active. Requests to export or delete data can be made through account settings. Details about service providers, security, and retention periods will be added here.</p></section>
              <section><h2 className="text-xl text-white">Your choices</h2><p className="mt-2">You can review privacy controls, export available account data, or request account deletion in Settings. Contact details for privacy questions will be added here.</p></section>
            </>
          ) : (
            <>
              <section><h2 className="text-xl text-white">Using Satellite</h2><p className="mt-2">By using Satellite, you agree to use the service lawfully and to keep your sign-in credentials secure. You are responsible for the content you add to your account.</p></section>
              <section><h2 className="text-xl text-white">Service and accounts</h2><p className="mt-2">Features may change as Satellite develops. You may stop using the service and request account deletion through Settings. Additional details about account suspension, service availability, and data exports will be added here.</p></section>
              <section><h2 className="text-xl text-white">Contact and updates</h2><p className="mt-2">This draft will be updated with the final terms and contact information before formal adoption.</p></section>
            </>
          )}
        </div>
      </article>
      <footer className="border-t border-white/10 px-5 py-6 text-center text-xs text-white/40">© 2027 Satellite</footer>
    </main>
  );
}
