/** Dark screen with a spinner while the photo viewer's code arrives. */
export function ViewerLoading() {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-sumi/98">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-bloom/30 border-t-bloom" />
    </div>
  );
}
