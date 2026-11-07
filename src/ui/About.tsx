import { useRef } from 'react';

/** Where the source code is published. */
const REPOSITORY = 'https://github.com/mahe-fi/hex-track-designer';

/**
 * The documentation pages: the site's front page, one folder up from the app on the published site (built by
 * pnpm build:site; not served by pnpm dev).
 */
const DOCS = `${import.meta.env.BASE_URL}../`;

/** The notices of the packages bundled with the app, written beside it by the build (scripts/thirdPartyNotices.ts). */
const NOTICES = `${import.meta.env.BASE_URL}third-party-notices.txt`;

/** A link that opens in a new tab, without giving that page a handle on this one. */
function OutLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

/**
 * The About button and its dialog: what the app is, credit to Hex TRAK's creators, the trademark disclaimer, privacy,
 * and the licences with a link to the third-party notices (docs/design.md §8). The credit's wording is a first one, until
 * Hex TRAK's creators answer (issue #25).
 */
export function About() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button className="about-button" onClick={() => dialog.current?.showModal()} title="About Hex Track Designer" aria-label="About">
        ?
      </button>
      <dialog
        ref={dialog}
        className="about"
        aria-labelledby="about-title"
        // A click on the backdrop lands on the dialog itself, not on its content: close then.
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
      >
        <div className="about-content">
          <h2 id="about-title">Hex Track Designer</h2>
          <p>A free, open-source planner for model railway layouts of hexagonal track tiles, in Hex TRAK (N scale) and Z Hex Track (Z scale): place the tiles, build levels and ramps, and get the list of track pieces and printed parts to buy or make.</p>
          <p>
            <a href={DOCS}>Documentation</a>: the hex systems, building the tiles and using the designer.{' '}
            <a href={`${DOCS}report.html`}>Report a problem</a>, with the exported layout attached.
          </p>
          <p>
            Hex Track Designer is inspired by and expands the original Hex TRAK, which was originated by Justin
            (TableTopRailroad) and developed with{' '}
            <OutLink href="https://traintrax.co.uk/hex-trak">Train Trax UK</OutLink>. The tiles and their geometry follow
            Terry Moore's <OutLink href="https://ntrak.org/Mini-Modules#hex">Hex-TRAK Introduction</OutLink>, published by
            NTRAK.
          </p>
          <p>
            Hex TRAK, KATO, Unitrack, Rokuhan and Märklin are their owners' names. This project is not affiliated with any of
            them; piece sizes come from their published catalogs.
          </p>
          <p>
            Runs entirely in your browser. Nothing is sent anywhere: your layout stays in this browser's storage until you
            export it.
          </p>
          <p>
            Code under the MIT licence, printable models under CC BY-NC-SA 4.0. <OutLink href={REPOSITORY}>Source code</OutLink>{' '}
            · <OutLink href={NOTICES}>Third-party notices</OutLink>
          </p>
          <div className="about-actions">
            <button autoFocus onClick={() => dialog.current?.close()}>
              Close
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
