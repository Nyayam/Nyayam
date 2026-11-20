/**
 * Nyayam's mark: an open bracket and a red dot, then the name. It is the research app's logo
 * (research/visual-direction/src/nyayam/Product.jsx, `Mark`), with the same geometry. The bracket and the name take
 * the surrounding text colour (ink on paper, light on the landing page's night); the dot is always the brand red.
 * The drawing is decorative: the link's name is "Nyayam, home".
 */
export default function BrandMark() {
  return (
    <>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 shrink-0">
        <path d="M8 3H4v18h4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="square" />
        <circle cx="15" cy="12" r="4.2" className="fill-brand" />
      </svg>
      <span className="display text-2xl leading-none">Nyayam</span>
    </>
  );
}
