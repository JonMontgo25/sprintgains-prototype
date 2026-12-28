import Link from "next/link";

export const metadata = { title: "Get the phone app · SprintGains" };

/** Public, so a tester can be sent straight here. Steps checked against iOS 26/27 and Chrome for Android, December 2026. */
export default function InstallPage() {
  return (
    <main className="auth">
      <p className="brand big">SprintGains</p>
      <h1>Put SprintGains on your phone</h1>
      <p className="muted">It gets its own icon and opens full screen, like any other app. There&apos;s nothing to download from an app store.</p>

      <section className="card">
        <h2>iPhone</h2>
        <ol className="steps">
          <li>Open <strong>sprintgains.app</strong> in Safari.</li>
          <li>Tap the <strong>Share</strong> button (a square with an arrow pointing up). If you don&apos;t see it, tap the menu button beside the address (<strong>☰</strong> or <strong>•••</strong>), then <strong>Share</strong>.</li>
          <li>Tap <strong>Add to Home Screen</strong>. You may need to scroll down or tap <strong>View More</strong> to find it.</li>
          <li>Leave <strong>Open as Web App</strong> on, and tap <strong>Add</strong>.</li>
        </ol>
      </section>

      <section className="card">
        <h2>Android</h2>
        <ol className="steps">
          <li>Open <strong>sprintgains.app</strong> in Chrome.</li>
          <li>Tap the <strong>⋮</strong> menu beside the address.</li>
          <li>Tap <strong>Install and create shortcut</strong>, then <strong>Install</strong>. Some phones say <strong>Add to Home screen</strong> instead.</li>
        </ol>
      </section>

      <p className="muted small">You may need to sign in again the first time you open it. SprintGains needs an internet connection.</p>
      <p><Link className="tap" href="/">Go to SprintGains</Link></p>
    </main>
  );
}
