export function Key({ children }) {
  return (
    <kbd className="keycap">
      <span className="visually-hidden">(</span>
      {children}
      <span className="visually-hidden">)</span>
    </kbd>
  );
}
