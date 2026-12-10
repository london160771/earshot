export function ScreenHeading({ children }) {
  return (
    <h1 tabIndex={-1} className="screen-heading">
      {children}
    </h1>
  );
}
