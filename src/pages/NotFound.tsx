import { Link } from "react-router";

export default function NotFound() {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-6 text-center">
      <span className="font-brush text-7xl text-gold" lang="ja" aria-hidden="true">四〇四</span>
      <h1 className="mt-4 font-display text-3xl font-bold text-ink md:text-4xl">
        Page not found
      </h1>
      <p className="mt-3 max-w-sm text-[15px] leading-7 text-muted">
        This address doesn’t lead to a page. The photos are all still here, though.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" state={{ scrollTo: "events" }} className="btn-paper washi">See the events</Link>
        <Link to="/frames" className="btn-line">Every frame</Link>
      </div>
    </div>
  );
}
