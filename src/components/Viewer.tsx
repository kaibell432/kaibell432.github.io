import { useState, type MouseEvent, type ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { ArrowTopRightIcon, Cross1Icon, DownloadIcon, FileTextIcon } from '@radix-ui/react-icons';
import { button, cn } from './ui';

/**
 * Anything that opens in the on-page viewer. PDFs only for now; add a new `kind`
 * here and a matching branch in `ViewerBody` to pop up other content later.
 */
export type Viewable = { kind: 'pdf'; title: string; src: string };

/** Links whose target the viewer can show inline. */
export const viewableFromHref = (href: string, title: string): Viewable | null =>
  /\.pdf($|[?#])/i.test(href) ? { kind: 'pdf', title, src: href } : null;

/**
 * A real link to the file that opens it in the viewer on a plain click. Modified
 * clicks (new tab, download) and no-JS visits still follow the link. Each link owns
 * its dialog, so it nests correctly inside other dialogs such as project details.
 */
export function ViewerLink({
  item,
  className,
  children,
}: {
  item: Viewable;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setOpen(true);
  }

  return (
    <>
      <a href={item.src} target="_blank" rel="noreferrer" onClick={onClick} className={className}>
        {children}
      </a>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 supports-[-webkit-touch-callout:none]:absolute bg-chassis/80 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
          {/* Sized to the page's content width: 70% of the viewport from 1024px. */}
          <Dialog.Popup className="fixed inset-x-3 top-3 bottom-3 flex flex-col overflow-hidden border-2 border-ink bg-bone text-ink transition-[translate,opacity] duration-300 ease-out-expo data-ending-style:translate-y-4 data-ending-style:opacity-0 data-starting-style:translate-y-4 data-starting-style:opacity-0 sm:inset-x-6 sm:top-6 sm:bottom-6 lg:inset-x-[15%] lg:top-8 lg:bottom-8">
            <header className="flex items-center gap-3 border-b-2 border-ink py-2 pr-2 pl-5">
              <FileTextIcon aria-hidden className="size-4 shrink-0" />
              <Dialog.Title className="min-w-0 flex-1 truncate font-wide font-extrabold uppercase">
                {item.title}
              </Dialog.Title>
              <a
                href={item.src}
                target="_blank"
                rel="noreferrer"
                className="grid size-11 place-items-center text-ink-muted hover:text-signal sm:inline-flex sm:h-11 sm:w-auto sm:items-center sm:gap-1.5 sm:px-3 sm:stamp sm:hover:text-ink"
              >
                <span className="max-sm:sr-only">Open in new tab</span>
                <ArrowTopRightIcon aria-hidden />
              </a>
              <a
                href={item.src}
                download
                aria-label={`Download ${item.title}`}
                className="grid size-11 place-items-center text-ink-muted hover:text-signal"
              >
                <DownloadIcon aria-hidden />
              </a>
              <Dialog.Close
                aria-label="Close"
                className="grid size-11 place-items-center text-ink-muted hover:text-signal"
              >
                <Cross1Icon aria-hidden />
              </Dialog.Close>
            </header>
            <ViewerBody item={item} />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

/** True where the browser can show a PDF inside the page (desktop browsers; not most phones). */
function canInlinePdf() {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
  if (navigator.pdfViewerEnabled === false) return false;
  return !window.matchMedia?.('(pointer: coarse)').matches;
}

/** Decided on first render, so a phone never mounts the PDF iframe it will not use. */
function useInlinePdf() {
  const [inline] = useState(canInlinePdf);
  return inline;
}

function ViewerBody({ item }: { item: Viewable }) {
  const inline = useInlinePdf();
  const [loaded, setLoaded] = useState(false);

  if (inline) {
    return (
      <div className="relative min-h-0 w-full flex-1 bg-bone-2">
        <iframe
          src={`${item.src}#view=FitH&navpanes=0`}
          title={item.title}
          aria-busy={!loaded}
          onLoad={() => setLoaded(true)}
          className="absolute inset-0 size-full"
        />
        {/* Stamped over the empty frame until the document has loaded. */}
        <div
          role="status"
          aria-hidden={loaded}
          className={cn(
            'pointer-events-none absolute inset-0 grid place-items-center transition-opacity duration-200',
            loaded && 'opacity-0',
          )}
        >
          <p className="border-2 border-ink bg-bone px-4 py-3 stamp text-ink-muted motion-safe:animate-pulse">
            Loading · {item.title}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid flex-1 place-items-center bg-bone-2 p-6 text-center">
      <div className="max-w-xs">
        <FileTextIcon aria-hidden className="mx-auto size-8" />
        <p className="mt-4 text-ink-muted">This device opens PDFs in its own viewer.</p>
        <div className="mt-6 flex flex-col gap-3">
          <a href={item.src} target="_blank" rel="noreferrer" className={cn(button.primaryOnBone, 'w-full')}>
            Open PDF
            <ArrowTopRightIcon aria-hidden />
          </a>
          <a href={item.src} download className={cn(button.ghostBone, 'w-full')}>
            <DownloadIcon aria-hidden />
            Download
          </a>
        </div>
      </div>
    </div>
  );
}
